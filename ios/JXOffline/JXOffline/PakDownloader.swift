import Foundation
import CryptoKit

struct PakEntry: Codable {
    let name: String
    let label: String
    let size: Int64
    let files: Int
    let sha256: String
}

struct PakManifest: Codable {
    let version: String
    let built: String
    let totalBytes: Int64
    let totalFiles: Int
    let packs: [PakEntry]
}

enum PakPackState: Equatable {
    case pending
    case verifying
    case downloading(bytesDone: Int64, bytesTotal: Int64)
    case done
    case failed(String)
}

protocol PakDownloaderDelegate: AnyObject {
    func pakDownloaderDidUpdate(overallDone: Int64, overallTotal: Int64, speedBps: Double, states: [String: PakPackState], currentLabel: String)
    func pakDownloaderDidFinishAll()
    func pakDownloaderDidFail(_ message: String)
    func pakDownloaderDidPause()
}

final class PakDownloader: NSObject, URLSessionDownloadDelegate {
    static let shared = PakDownloader()
    static let manifestURLKey = "JXOffline.LastManifestURL"

    let documentsDir: URL
    let paksDir: URL
    let tmpDir: URL
    let duLieuDir: URL

    weak var delegate: PakDownloaderDelegate?

    private var session: URLSession!
    private var currentManifest: PakManifest?
    private var currentBaseURL: URL?
    private var packStates: [String: PakPackState] = [:]
    private var completedBytesBeforeCurrent: Int64 = 0
    private var activePackIndex: Int = 0
    private var activeTask: URLSessionDownloadTask?
    private var savedResumeData: Data?
    private var isPaused: Bool = false
    private var isRunning: Bool = false

    private var lastSpeedTime: TimeInterval = 0
    private var lastSpeedBytes: Int64 = 0
    private var currentSpeedBps: Double = 0

    override private init() {
        documentsDir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        paksDir = documentsDir.appendingPathComponent("paks", isDirectory: true)
        tmpDir = paksDir.appendingPathComponent(".tmp", isDirectory: true)
        duLieuDir = documentsDir.appendingPathComponent("du-lieu", isDirectory: true)
        super.init()

        try? FileManager.default.createDirectory(at: paksDir, withIntermediateDirectories: true)
        try? FileManager.default.createDirectory(at: tmpDir, withIntermediateDirectories: true)
        try? FileManager.default.createDirectory(at: duLieuDir, withIntermediateDirectories: true)

        let cfg = URLSessionConfiguration.default
        cfg.timeoutIntervalForRequest = 60
        cfg.timeoutIntervalForResource = 60 * 60 * 6 // 6 giờ cho gói 6 GB
        cfg.waitsForConnectivity = true
        session = URLSession(configuration: cfg, delegate: self, delegateQueue: .main)
    }

    var savedManifestURL: String {
        get {
            if let s = UserDefaults.standard.string(forKey: Self.manifestURLKey), !s.isEmpty {
                return s
            }
            return (Bundle.main.object(forInfoDictionaryKey: "JXDefaultManifestURL") as? String) ?? ""
        }
        set {
            UserDefaults.standard.set(newValue, forKey: Self.manifestURLKey)
        }
    }

    var requiredDataVersion: String {
        let v = (Bundle.main.object(forInfoDictionaryKey: "JXRequiredDataVersion") as? String) ?? "1"
        return v.isEmpty ? "1" : v
    }

    func localManifest() -> PakManifest? {
        let url = paksDir.appendingPathComponent("manifest.json")
        guard let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(PakManifest.self, from: data)
    }

    func isDataComplete() -> Bool {
        guard let m = localManifest(), !m.packs.isEmpty else { return false }
        let reqNum = Int(requiredDataVersion) ?? 1
        let curNum = Int(m.version) ?? 0
        if curNum < reqNum { return false }
        let fm = FileManager.default
        for p in m.packs {
            let f = paksDir.appendingPathComponent(p.name)
            guard let attr = try? fm.attributesOfItem(atPath: f.path),
                  let sz = attr[.size] as? Int64,
                  sz == p.size else {
                return false
            }
        }
        return true
    }

    func normalizeManifestURL(_ raw: String) -> (manifestURL: URL, baseURL: URL)? {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, let u = URL(string: trimmed), u.scheme == "http" || u.scheme == "https" else {
            return nil
        }
        if u.lastPathComponent.lowercased() == "manifest.json" {
            return (u, u.deletingLastPathComponent())
        }
        let base = u.path.hasSuffix("/") ? u : u.appendingPathComponent("")
        return (base.appendingPathComponent("manifest.json"), base)
    }

    func fetchManifest(rawURL: String, completion: @escaping (Result<(PakManifest, URL), Error>) -> Void) {
        guard let pair = normalizeManifestURL(rawURL) else {
            let err = NSError(domain: "PakDownloader", code: -1, userInfo: [NSLocalizedDescriptionKey: "URL không hợp lệ. Ví dụ: http://192.168.1.10:8102/manifest.json"])
            completion(.failure(err))
            return
        }
        savedManifestURL = pair.manifestURL.absoluteString
        var req = URLRequest(url: pair.manifestURL)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 20

        let task = URLSession.shared.dataTask(with: req) { data, resp, err in
            DispatchQueue.main.async {
                if let err = err {
                    completion(.failure(err))
                    return
                }
                if let http = resp as? HTTPURLResponse, !(200...299).contains(http.statusCode) {
                    let e = NSError(domain: "PakDownloader", code: http.statusCode, userInfo: [NSLocalizedDescriptionKey: "Máy chủ trả HTTP \(http.statusCode) khi tải manifest.json"])
                    completion(.failure(e))
                    return
                }
                guard let data = data else {
                    let e = NSError(domain: "PakDownloader", code: -2, userInfo: [NSLocalizedDescriptionKey: "Không nhận được dữ liệu manifest.json"])
                    completion(.failure(e))
                    return
                }
                do {
                    let manifest = try JSONDecoder().decode(PakManifest.self, from: data)
                    guard !manifest.packs.isEmpty else {
                        throw NSError(domain: "PakDownloader", code: -3, userInfo: [NSLocalizedDescriptionKey: "manifest.json không có gói .pak nào."])
                    }
                    completion(.success((manifest, pair.baseURL)))
                } catch {
                    completion(.failure(error))
                }
            }
        }
        task.resume()
    }

    func startDownload(baseURL: URL, manifest: PakManifest) {
        if isRunning && isPaused {
            resume()
            return
        }
        currentBaseURL = baseURL
        currentManifest = manifest
        isPaused = false
        isRunning = true
        savedResumeData = nil
        packStates = [:]
        completedBytesBeforeCurrent = 0
        activePackIndex = 0
        lastSpeedTime = Date().timeIntervalSince1970
        lastSpeedBytes = 0
        currentSpeedBps = 0

        for p in manifest.packs {
            packStates[p.name] = .pending
        }
        notifyProgress(currentLabel: "Đang kiểm tra dữ liệu đã có...")
        processNextPack()
    }

    func pause() {
        guard isRunning, !isPaused else { return }
        isPaused = true
        activeTask?.cancel(byProducingResumeData: { [weak self] data in
            DispatchQueue.main.async {
                self?.savedResumeData = data
                self?.activeTask = nil
                self?.currentSpeedBps = 0
                self?.delegate?.pakDownloaderDidPause()
            }
        })
    }

    func resume() {
        guard isRunning, isPaused, let manifest = currentManifest, activePackIndex < manifest.packs.count else { return }
        isPaused = false
        lastSpeedTime = Date().timeIntervalSince1970
        lastSpeedBytes = completedBytesBeforeCurrent
        if let rd = savedResumeData {
            savedResumeData = nil
            let task = session.downloadTask(withResumeData: rd)
            activeTask = task
            task.resume()
        } else {
            processNextPack()
        }
    }

    func cancel() {
        isPaused = false
        isRunning = false
        savedResumeData = nil
        activeTask?.cancel()
        activeTask = nil
        currentSpeedBps = 0
    }

    func clearTmp() {
        try? FileManager.default.removeItem(at: tmpDir)
        try? FileManager.default.createDirectory(at: tmpDir, withIntermediateDirectories: true)
    }

    func deleteAllPaks() {
        cancel()
        try? FileManager.default.removeItem(at: paksDir)
        try? FileManager.default.createDirectory(at: paksDir, withIntermediateDirectories: true)
        try? FileManager.default.createDirectory(at: tmpDir, withIntermediateDirectories: true)
    }

    private func processNextPack() {
        guard isRunning, !isPaused, let manifest = currentManifest, let baseURL = currentBaseURL else { return }
        if activePackIndex >= manifest.packs.count {
            // Lưu manifest.json cục bộ sau khi đã đủ và khớp SHA-256 mọi gói
            if let data = try? JSONEncoder().encode(manifest) {
                try? data.write(to: paksDir.appendingPathComponent("manifest.json"), options: .atomic)
            }
            isRunning = false
            clearTmp()
            notifyProgress(currentLabel: "Hoàn tất 100%!")
            delegate?.pakDownloaderDidFinishAll()
            return
        }

        let pack = manifest.packs[activePackIndex]
        let destURL = paksDir.appendingPathComponent(pack.name)

        // Kiểm tra nhanh nếu file đã tồn tại và đúng size + SHA-256
        if let attr = try? FileManager.default.attributesOfItem(atPath: destURL.path),
           let sz = attr[.size] as? Int64, sz == pack.size {
            packStates[pack.name] = .verifying
            notifyProgress(currentLabel: "Đang kiểm tra \(pack.name)...")
            verifySHA256(url: destURL, expected: pack.sha256) { [weak self] ok in
                guard let self = self, self.isRunning, !self.isPaused else { return }
                if ok {
                    self.packStates[pack.name] = .done
                    self.completedBytesBeforeCurrent += pack.size
                    self.activePackIndex += 1
                    self.processNextPack()
                } else {
                    try? FileManager.default.removeItem(at: destURL)
                    self.beginDownload(pack: pack, baseURL: baseURL)
                }
            }
            return
        }

        beginDownload(pack: pack, baseURL: baseURL)
    }

    private func beginDownload(pack: PakEntry, baseURL: URL) {
        let packURL = baseURL.appendingPathComponent(pack.name)
        packStates[pack.name] = .downloading(bytesDone: 0, bytesTotal: pack.size)
        notifyProgress(currentLabel: "Đang tải \(pack.label) (\(pack.name))...")

        let task = session.downloadTask(with: packURL)
        activeTask = task
        task.resume()
    }

    private func verifySHA256(url: URL, expected: String, completion: @escaping (Bool) -> Void) {
        DispatchQueue.global(qos: .utility).async {
            var ok = false
            if let handle = try? FileHandle(forReadingFrom: url) {
                defer { try? handle.close() }
                var hasher = SHA256()
                var done = false
                while !done {
                    autoreleasepool {
                        let chunk = handle.readData(ofLength: 1024 * 1024)
                        if chunk.isEmpty {
                            done = true
                        } else {
                            hasher.update(data: chunk)
                        }
                    }
                }
                let digest = hasher.finalize().map { String(format: "%02x", $0) }.joined()
                ok = (digest.lowercased() == expected.lowercased())
            }
            DispatchQueue.main.async {
                completion(ok)
            }
        }
    }

    private func notifyProgress(currentDone: Int64 = 0, currentLabel: String) {
        guard let m = currentManifest else { return }
        let overall = min(m.totalBytes, completedBytesBeforeCurrent + currentDone)
        delegate?.pakDownloaderDidUpdate(
            overallDone: overall,
            overallTotal: m.totalBytes,
            speedBps: currentSpeedBps,
            states: packStates,
            currentLabel: currentLabel
        )
    }

    // MARK: - URLSessionDownloadDelegate

    func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didWriteData bytesWritten: Int64, totalBytesWritten: Int64, totalBytesExpectedToWrite: Int64) {
        guard let m = currentManifest, activePackIndex < m.packs.count else { return }
        let pack = m.packs[activePackIndex]
        let now = Date().timeIntervalSince1970
        let totalSoFar = completedBytesBeforeCurrent + totalBytesWritten
        if now - lastSpeedTime >= 0.35 {
            let dt = now - lastSpeedTime
            let db = totalSoFar - lastSpeedBytes
            currentSpeedBps = max(0, Double(db) / dt)
            lastSpeedTime = now
            lastSpeedBytes = totalSoFar
        }
        packStates[pack.name] = .downloading(bytesDone: totalBytesWritten, bytesTotal: pack.size)
        notifyProgress(currentDone: totalBytesWritten, currentLabel: "Đang tải \(pack.label) (\(pack.name))...")
    }

    func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didFinishDownloadingTo location: URL) {
        guard let m = currentManifest, activePackIndex < m.packs.count else { return }
        let pack = m.packs[activePackIndex]

        if let http = downloadTask.response as? HTTPURLResponse, !(200...299).contains(http.statusCode) {
            isRunning = false
            let msg = "Tải \(pack.name) lỗi HTTP \(http.statusCode)"
            packStates[pack.name] = .failed(msg)
            notifyProgress(currentLabel: msg)
            delegate?.pakDownloaderDidFail(msg)
            return
        }

        let stagedURL = tmpDir.appendingPathComponent(pack.name + ".part")
        let destURL = paksDir.appendingPathComponent(pack.name)
        try? FileManager.default.removeItem(at: stagedURL)
        do {
            try FileManager.default.moveItem(at: location, to: stagedURL)
        } catch {
            isRunning = false
            let msg = "Không lưu được \(pack.name): \(error.localizedDescription)"
            packStates[pack.name] = .failed(msg)
            delegate?.pakDownloaderDidFail(msg)
            return
        }

        packStates[pack.name] = .verifying
        notifyProgress(currentDone: pack.size, currentLabel: "Đang xác minh SHA-256 \(pack.name)...")
        verifySHA256(url: stagedURL, expected: pack.sha256) { [weak self] ok in
            guard let self = self else { return }
            if !ok {
                try? FileManager.default.removeItem(at: stagedURL)
                self.isRunning = false
                let msg = "File \(pack.name) sai mã SHA-256 (có thể rớt mạng). Bấm Tải lại để thử lại."
                self.packStates[pack.name] = .failed(msg)
                self.notifyProgress(currentLabel: msg)
                self.delegate?.pakDownloaderDidFail(msg)
                return
            }
            try? FileManager.default.removeItem(at: destURL)
            do {
                try FileManager.default.moveItem(at: stagedURL, to: destURL)
            } catch {
                self.isRunning = false
                let msg = "Không di chuyển được \(pack.name): \(error.localizedDescription)"
                self.packStates[pack.name] = .failed(msg)
                self.delegate?.pakDownloaderDidFail(msg)
                return
            }
            self.activeTask = nil
            self.packStates[pack.name] = .done
            self.completedBytesBeforeCurrent += pack.size
            self.activePackIndex += 1
            self.processNextPack()
        }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let error = error else { return }
        if isPaused { return }
        let nsErr = error as NSError
        if nsErr.domain == NSURLErrorDomain && nsErr.code == NSURLErrorCancelled { return }
        isRunning = false
        savedResumeData = nsErr.userInfo[NSURLSessionDownloadTaskResumeData] as? Data
        let msg = "Lỗi mạng: \(error.localizedDescription)"
        if let m = currentManifest, activePackIndex < m.packs.count {
            packStates[m.packs[activePackIndex].name] = .failed(msg)
        }
        notifyProgress(currentLabel: msg)
        delegate?.pakDownloaderDidFail(msg)
    }
}
