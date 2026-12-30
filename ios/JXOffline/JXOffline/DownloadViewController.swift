import UIKit

final class DownloadViewController: UIViewController, PakDownloaderDelegate, UITableViewDataSource, UITextFieldDelegate {
    var onEnterGame: (() -> Void)?

    private let urlField = UITextField()
    private let downloadBtn = UIButton(type: .system)
    private let pauseBtn = UIButton(type: .system)
    private let checkBtn = UIButton(type: .system)
    private let enterBtn = UIButton(type: .system)
    private let saveInfoBtn = UIButton(type: .system)

    private let statusLabel = UILabel()
    private let overallLabel = UILabel()
    private let overallProgress = UIProgressView(progressViewStyle: .default)
    private let tableView = UITableView(frame: .zero, style: .plain)

    private var manifest: PakManifest?
    private var packStates: [String: PakPackState] = [:]
    private var paused = false

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.08, green: 0.06, blue: 0.05, alpha: 1.0)
        PakDownloader.shared.delegate = self
        manifest = PakDownloader.shared.localManifest()
        setupUI()
        refreshButtons()
        if let m = manifest {
            for p in m.packs {
                let f = PakDownloader.shared.paksDir.appendingPathComponent(p.name)
                if let attr = try? FileManager.default.attributesOfItem(atPath: f.path),
                   let sz = attr[.size] as? Int64, sz == p.size {
                    packStates[p.name] = .done
                } else {
                    packStates[p.name] = .pending
                }
            }
            tableView.reloadData()
        }
    }

    override var prefersStatusBarHidden: Bool { true }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        UIApplication.shared.isIdleTimerDisabled = false
    }

    private func setupUI() {
        let gold = UIColor(red: 0.90, green: 0.72, blue: 0.32, alpha: 1.0)
        let cardBg = UIColor(red: 0.14, green: 0.11, blue: 0.09, alpha: 1.0)

        let title = UILabel()
        title.text = "VLTK Offline — Tải Dữ Liệu Game"
        title.textColor = gold
        title.font = .boldSystemFont(ofSize: 22)
        title.textAlignment = .center
        title.numberOfLines = 2

        let subtitle = UILabel()
        subtitle.text = "Tải 1 lần vào Documents/paks rồi chơi offline 100%, không cần PC. Bản cập nhật mới chỉ tải gói bổ sung, giữ nguyên 5.9 GB cũ."
        subtitle.textColor = UIColor(white: 0.78, alpha: 1.0)
        subtitle.font = .systemFont(ofSize: 13)
        subtitle.textAlignment = .center
        subtitle.numberOfLines = 0

        urlField.backgroundColor = cardBg
        urlField.textColor = .white
        urlField.layer.cornerRadius = 8
        urlField.layer.borderWidth = 1
        urlField.layer.borderColor = gold.withAlphaComponent(0.45).cgColor
        urlField.font = .monospacedSystemFont(ofSize: 13, weight: .regular)
        urlField.autocapitalizationType = .none
        urlField.autocorrectionType = .no
        urlField.keyboardType = .URL
        urlField.returnKeyType = .go
        urlField.clearButtonMode = .whileEditing
        urlField.leftView = UIView(frame: CGRect(x: 0, y: 0, width: 10, height: 1))
        urlField.leftViewMode = .always
        urlField.attributedPlaceholder = NSAttributedString(
            string: "https://.../manifest.json hoặc http://IP:8102/manifest.json",
            attributes: [.foregroundColor: UIColor(white: 0.45, alpha: 1.0)]
        )
        urlField.text = PakDownloader.shared.savedManifestURL
        urlField.delegate = self

        styleButton(downloadBtn, title: "Tải dữ liệu (Full)", bg: UIColor(red: 0.58, green: 0.24, blue: 0.12, alpha: 1.0), fg: .white)
        styleButton(pauseBtn, title: "Tạm dừng", bg: cardBg, fg: gold)
        styleButton(checkBtn, title: "Kiểm tra", bg: cardBg, fg: .white)
        styleButton(enterBtn, title: "Vào game ngay", bg: UIColor(red: 0.18, green: 0.48, blue: 0.24, alpha: 1.0), fg: .white)
        styleButton(saveInfoBtn, title: "Vị trí lưu game (Backup / Chuyển save PC)", bg: .clear, fg: gold)
        saveInfoBtn.titleLabel?.font = .systemFont(ofSize: 13, weight: .medium)

        downloadBtn.addTarget(self, action: #selector(onTapDownload), for: .touchUpInside)
        pauseBtn.addTarget(self, action: #selector(onTapPause), for: .touchUpInside)
        checkBtn.addTarget(self, action: #selector(onTapCheck), for: .touchUpInside)
        enterBtn.addTarget(self, action: #selector(onTapEnter), for: .touchUpInside)
        saveInfoBtn.addTarget(self, action: #selector(onTapSaveInfo), for: .touchUpInside)

        let btnRow1 = UIStackView(arrangedSubviews: [downloadBtn, pauseBtn])
        btnRow1.spacing = 10
        btnRow1.distribution = .fillEqually

        let btnRow2 = UIStackView(arrangedSubviews: [checkBtn, enterBtn])
        btnRow2.spacing = 10
        btnRow2.distribution = .fillEqually

        let hasOld = (PakDownloader.shared.localManifest() != nil) && !PakDownloader.shared.isDataComplete()
        statusLabel.text = PakDownloader.shared.isDataComplete()
            ? "Dữ liệu đã đầy đủ — sẵn sàng vào game!"
            : (hasOld
                ? "Có bản cập nhật dữ liệu mới (3 phái Vũ Hồn, Tiêu Dao, Dương Môn)! Bấm Tải dữ liệu để tải gói bổ sung — giữ nguyên 5.9 GB cũ."
                : "Nhập URL manifest.json rồi bấm Tải dữ liệu (Full).")
        statusLabel.textColor = .white
        statusLabel.font = .systemFont(ofSize: 14, weight: .medium)
        statusLabel.numberOfLines = 0

        overallLabel.text = ""
        overallLabel.textColor = gold
        overallLabel.font = .monospacedDigitSystemFont(ofSize: 13, weight: .semibold)

        overallProgress.trackTintColor = UIColor(white: 0.2, alpha: 1.0)
        overallProgress.progressTintColor = gold
        overallProgress.layer.cornerRadius = 4
        overallProgress.clipsToBounds = true
        overallProgress.progress = PakDownloader.shared.isDataComplete() ? 1.0 : 0.0

        tableView.backgroundColor = cardBg
        tableView.layer.cornerRadius = 10
        tableView.layer.borderWidth = 1
        tableView.layer.borderColor = gold.withAlphaComponent(0.25).cgColor
        tableView.separatorColor = UIColor(white: 1.0, alpha: 0.08)
        tableView.dataSource = self
        tableView.allowsSelection = false

        let stack = UIStackView(arrangedSubviews: [
            title, subtitle, urlField, btnRow1, btnRow2,
            statusLabel, overallLabel, overallProgress, tableView, saveInfoBtn
        ])
        stack.axis = .vertical
        stack.spacing = 10
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(stack)

        let prefWidth = stack.widthAnchor.constraint(equalTo: view.safeAreaLayoutGuide.widthAnchor, constant: -32)
        prefWidth.priority = .defaultHigh
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 16),
            stack.centerXAnchor.constraint(equalTo: view.safeAreaLayoutGuide.centerXAnchor),
            stack.widthAnchor.constraint(lessThanOrEqualToConstant: 580),
            stack.leadingAnchor.constraint(greaterThanOrEqualTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 16),
            stack.trailingAnchor.constraint(lessThanOrEqualTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -16),
            prefWidth,
            stack.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -12),
            urlField.heightAnchor.constraint(equalToConstant: 42),
            downloadBtn.heightAnchor.constraint(equalToConstant: 44),
            checkBtn.heightAnchor.constraint(equalToConstant: 44),
            overallProgress.heightAnchor.constraint(equalToConstant: 8),
        ])
    }

    private func styleButton(_ btn: UIButton, title: String, bg: UIColor, fg: UIColor) {
        btn.setTitle(title, for: .normal)
        btn.setTitleColor(fg, for: .normal)
        btn.setTitleColor(fg.withAlphaComponent(0.4), for: .disabled)
        btn.backgroundColor = bg
        btn.titleLabel?.font = .boldSystemFont(ofSize: 14)
        btn.layer.cornerRadius = 8
    }

    private func refreshButtons() {
        let ready = PakDownloader.shared.isDataComplete()
        enterBtn.isEnabled = ready
        enterBtn.alpha = ready ? 1.0 : 0.45
        pauseBtn.setTitle(paused ? "Tiếp tục" : "Tạm dừng", for: .normal)
    }

    private func formatBytes(_ b: Int64) -> String {
        let mb = Double(b) / 1_048_576.0
        if mb >= 1024 {
            return String(format: "%.2f GB", mb / 1024.0)
        }
        return String(format: "%.1f MB", mb)
    }

    func textFieldShouldReturn(_ textField: UITextField) -> Bool {
        textField.resignFirstResponder()
        onTapDownload()
        return true
    }

    @objc private func onTapDownload() {
        view.endEditing(true)
        let raw = urlField.text ?? ""
        statusLabel.text = "Đang đọc manifest.json..."
        downloadBtn.isEnabled = false
        paused = false
        UIApplication.shared.isIdleTimerDisabled = true

        PakDownloader.shared.fetchManifest(rawURL: raw) { [weak self] result in
            guard let self = self else { return }
            switch result {
            case .failure(let err):
                self.downloadBtn.isEnabled = true
                UIApplication.shared.isIdleTimerDisabled = false
                self.statusLabel.text = "Không kết nối được: \(err.localizedDescription)"
            case .success(let (m, baseURL)):
                self.manifest = m
                self.tableView.reloadData()
                PakDownloader.shared.startDownload(baseURL: baseURL, manifest: m)
                self.refreshButtons()
            }
        }
    }

    @objc private func onTapPause() {
        if paused {
            paused = false
            UIApplication.shared.isIdleTimerDisabled = true
            PakDownloader.shared.resume()
        } else {
            paused = true
            UIApplication.shared.isIdleTimerDisabled = false
            PakDownloader.shared.pause()
        }
        refreshButtons()
    }

    @objc private func onTapCheck() {
        let ok = PakDownloader.shared.isDataComplete()
        statusLabel.text = ok ? "Dữ liệu đầy đủ và khớp kích thước! Bấm Vào game ngay." : "Chưa đủ dữ liệu (.pak). Hãy bấm Tải dữ liệu (Full)."
        refreshButtons()
    }

    @objc private func onTapEnter() {
        guard PakDownloader.shared.isDataComplete() else { return }
        onEnterGame?()
    }

    @objc private func onTapSaveInfo() {
        let msg = """
        Toàn bộ save nằm tại:
        Documents/du-lieu/tai-khoan/<ten>.json

        Toàn bộ gói tài nguyên nằm tại:
        Documents/paks/*.pak

        Trong LiveContainer / ứng dụng Tệp (Files), anh có thể sao lưu hoặc chép tài khoản qua lại với PC dễ dàng. Cài đè bản IPA mới không mất dữ liệu!
        """
        let ac = UIAlertController(title: "Vị trí dữ liệu trên iPhone", message: msg, preferredStyle: .alert)
        ac.addAction(UIAlertAction(title: "Đóng", style: .default))
        present(ac, animated: true)
    }

    // MARK: - PakDownloaderDelegate

    func pakDownloaderDidUpdate(overallDone: Int64, overallTotal: Int64, speedBps: Double, states: [String: PakPackState], currentLabel: String) {
        packStates = states
        statusLabel.text = currentLabel
        let ratio = overallTotal > 0 ? Float(Double(overallDone) / Double(overallTotal)) : 0
        overallProgress.setProgress(ratio, animated: false)
        let speedMb = speedBps / 1_048_576.0
        overallLabel.text = String(format: "%@ / %@ (%.1f%%) · %.2f MB/s", formatBytes(overallDone), formatBytes(overallTotal), ratio * 100, speedMb)
        tableView.reloadData()
    }

    func pakDownloaderDidFinishAll() {
        UIApplication.shared.isIdleTimerDisabled = false
        downloadBtn.isEnabled = true
        paused = false
        overallProgress.setProgress(1.0, animated: true)
        statusLabel.text = "Tải xong 100%! Có thể tắt mạng/PC và chơi offline."
        refreshButtons()
    }

    func pakDownloaderDidFail(_ message: String) {
        UIApplication.shared.isIdleTimerDisabled = false
        downloadBtn.isEnabled = true
        paused = false
        statusLabel.text = message
        refreshButtons()
    }

    func pakDownloaderDidPause() {
        statusLabel.text = "Đã tạm dừng. Bấm Tiếp tục để tải nốt."
        refreshButtons()
    }

    // MARK: - UITableViewDataSource

    func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int {
        manifest?.packs.count ?? 0
    }

    func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell = tableView.dequeueReusableCell(withIdentifier: "pak") ?? UITableViewCell(style: .subtitle, reuseIdentifier: "pak")
        cell.backgroundColor = .clear
        cell.textLabel?.textColor = .white
        cell.textLabel?.font = .systemFont(ofSize: 13, weight: .semibold)
        cell.detailTextLabel?.font = .monospacedDigitSystemFont(ofSize: 12, weight: .regular)

        guard let pack = manifest?.packs[indexPath.row] else { return cell }
        let st = packStates[pack.name] ?? .pending
        cell.textLabel?.text = "\(pack.name) — \(pack.label) (\(formatBytes(pack.size)))"
        switch st {
        case .pending:
            cell.detailTextLabel?.text = "Chờ tải"
            cell.detailTextLabel?.textColor = UIColor(white: 0.6, alpha: 1.0)
        case .verifying:
            cell.detailTextLabel?.text = "Đang xác minh SHA-256..."
            cell.detailTextLabel?.textColor = UIColor.systemYellow
        case .downloading(let done, let total):
            let pct = total > 0 ? Double(done) * 100.0 / Double(total) : 0
            cell.detailTextLabel?.text = String(format: "Đang tải %@ / %@ (%.1f%%)", formatBytes(done), formatBytes(total), pct)
            cell.detailTextLabel?.textColor = UIColor.systemOrange
        case .done:
            cell.detailTextLabel?.text = "✓ Hoàn tất"
            cell.detailTextLabel?.textColor = UIColor.systemGreen
        case .failed(let msg):
            cell.detailTextLabel?.text = "✗ \(msg)"
            cell.detailTextLabel?.textColor = UIColor.systemRed
        }
        return cell
    }
}
