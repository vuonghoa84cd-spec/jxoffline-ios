import UIKit
import WebKit

final class GameViewController: UIViewController, WKUIDelegate, WKNavigationDelegate {
    static let bootInProgressKey = "JXOffline.LastBootInProgress"

    var onOpenDownloader: (() -> Void)?

    private var webView: WKWebView?
    private let overlay = UIView()
    private let overlayLabel = UILabel()
    private let logView = UITextView()
    private let logActions = UIStackView()
    private let spinner = UIActivityIndicatorView(style: .large)
    private var serverPort: Int = 0
    private var pollTimer: Timer?
    private var pollStart: TimeInterval = 0
    private var logFileURL: URL?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        UIApplication.shared.isIdleTimerDisabled = true
        setupOverlay()
        bootServerAndLoad()
        NotificationCenter.default.addObserver(self, selector: #selector(onForeground), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    deinit {
        pollTimer?.invalidate()
        NotificationCenter.default.removeObserver(self)
    }

    override func didReceiveMemoryWarning() {
        super.didReceiveMemoryWarning()
        webView?.evaluateJavaScript("window.__jxLowMemory && window.__jxLowMemory()", completionHandler: nil)
    }

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    private func setupOverlay() {
        overlay.backgroundColor = UIColor(red: 0.06, green: 0.05, blue: 0.04, alpha: 1.0)
        overlay.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(overlay)

        spinner.color = UIColor(red: 0.90, green: 0.72, blue: 0.32, alpha: 1.0)
        spinner.startAnimating()

        overlayLabel.text = "Đang khởi động máy chủ nội bộ..."
        overlayLabel.textColor = .white
        overlayLabel.font = .systemFont(ofSize: 15, weight: .medium)
        overlayLabel.textAlignment = .center
        overlayLabel.numberOfLines = 0

        logView.isEditable = false
        logView.isSelectable = true
        logView.isHidden = true
        logView.backgroundColor = UIColor(white: 0.08, alpha: 1.0)
        logView.textColor = UIColor(white: 0.85, alpha: 1.0)
        logView.font = .monospacedSystemFont(ofSize: 11, weight: .regular)
        logView.layer.cornerRadius = 8
        logView.layer.borderWidth = 1
        logView.layer.borderColor = UIColor(white: 1.0, alpha: 0.16).cgColor
        logView.translatesAutoresizingMaskIntoConstraints = false

        let copyBtn = UIButton(type: .system)
        copyBtn.setTitle("Copy log", for: .normal)
        copyBtn.setTitleColor(.white, for: .normal)
        copyBtn.backgroundColor = UIColor(white: 0.20, alpha: 1.0)
        copyBtn.titleLabel?.font = .boldSystemFont(ofSize: 13)
        copyBtn.layer.cornerRadius = 7
        copyBtn.contentEdgeInsets = UIEdgeInsets(top: 8, left: 14, bottom: 8, right: 14)
        copyBtn.addTarget(self, action: #selector(onTapCopyLog), for: .touchUpInside)

        let pakBtn = UIButton(type: .system)
        pakBtn.setTitle("Quản lý .pak", for: .normal)
        pakBtn.setTitleColor(UIColor(red: 0.90, green: 0.72, blue: 0.32, alpha: 1.0), for: .normal)
        pakBtn.backgroundColor = UIColor(red: 0.16, green: 0.12, blue: 0.09, alpha: 1.0)
        pakBtn.titleLabel?.font = .boldSystemFont(ofSize: 13)
        pakBtn.layer.cornerRadius = 7
        pakBtn.contentEdgeInsets = UIEdgeInsets(top: 8, left: 14, bottom: 8, right: 14)
        pakBtn.addTarget(self, action: #selector(onTapManagePaks), for: .touchUpInside)

        logActions.addArrangedSubview(copyBtn)
        logActions.addArrangedSubview(pakBtn)
        logActions.spacing = 10
        logActions.distribution = .fillEqually
        logActions.isHidden = true

        let stack = UIStackView(arrangedSubviews: [spinner, overlayLabel, logView, logActions])
        stack.axis = .vertical
        stack.spacing = 12
        stack.alignment = .center
        stack.translatesAutoresizingMaskIntoConstraints = false
        overlay.addSubview(stack)

        NSLayoutConstraint.activate([
            overlay.topAnchor.constraint(equalTo: view.topAnchor),
            overlay.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            overlay.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            overlay.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            stack.centerXAnchor.constraint(equalTo: overlay.centerXAnchor),
            stack.centerYAnchor.constraint(equalTo: overlay.centerYAnchor),
            stack.leadingAnchor.constraint(greaterThanOrEqualTo: overlay.leadingAnchor, constant: 20),
            stack.trailingAnchor.constraint(lessThanOrEqualTo: overlay.trailingAnchor, constant: -20),
            logView.widthAnchor.constraint(equalTo: overlay.widthAnchor, constant: -40),
            logView.heightAnchor.constraint(equalToConstant: 200),
            logActions.widthAnchor.constraint(equalTo: logView.widthAnchor),
        ])
    }

    private func readBootLogTail(maxChars: Int = 4000) -> String {
        guard let url = logFileURL,
              let txt = try? String(contentsOf: url, encoding: .utf8),
              !txt.isEmpty else {
            return "(Chưa có dữ liệu trong node-boot.log)"
        }
        if txt.count <= maxChars { return txt }
        return String(txt.suffix(maxChars))
    }

    private func showBootLog() {
        logView.isHidden = false
        logActions.isHidden = false
        logView.text = readBootLogTail()
        if logView.text.count > 0 {
            let range = NSRange(location: max(0, logView.text.count - 1), length: 1)
            logView.scrollRangeToVisible(range)
        }
    }

    @objc private func onTapCopyLog() {
        UIPasteboard.general.string = readBootLogTail(maxChars: 16000)
        overlayLabel.text = "Đã copy log vào bộ nhớ tạm!"
    }

    @objc private func onTapManagePaks() {
        pollTimer?.invalidate()
        pollTimer = nil
        UserDefaults.standard.set(false, forKey: Self.bootInProgressKey)
        onOpenDownloader?()
    }

    private func bootServerAndLoad() {
        guard let gameDir = Bundle.main.url(forResource: "game", withExtension: nil) else {
            overlayLabel.text = "Lỗi: không tìm thấy thư mục Resources/game trong gói IPA."
            spinner.stopAnimating()
            logActions.isHidden = false
            return
        }
        let bootScript = gameDir.appendingPathComponent("node-boot.js").path
        let docs = PakDownloader.shared.documentsDir
        let portFile = docs.appendingPathComponent("node-port.txt")
        let logFile = docs.appendingPathComponent("node-boot.log")
        self.logFileURL = logFile
        try? FileManager.default.removeItem(at: portFile)

        UserDefaults.standard.set(true, forKey: Self.bootInProgressKey)
        UserDefaults.standard.synchronize()

        NodeRunner.startEngine(
            withScript: bootScript,
            duLieuDir: PakDownloader.shared.duLieuDir.path,
            pakDir: PakDownloader.shared.paksDir.path,
            portFile: portFile.path,
            logFile: logFile.path
        )

        pollStart = Date().timeIntervalSince1970
        pollTimer?.invalidate()
        pollTimer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
            self?.checkReady(portFile: portFile)
        }
    }

    private func checkReady(portFile: URL) {
        let elapsed = Date().timeIntervalSince1970 - pollStart
        if elapsed > 4 {
            showBootLog()
        }
        if elapsed > 35 {
            pollTimer?.invalidate()
            pollTimer = nil
            spinner.stopAnimating()
            overlayLabel.text = "Khởi động máy chủ nội bộ quá lâu. Bấm Copy log gửi lại để kiểm tra."
            showBootLog()
            return
        }
        guard let str = try? String(contentsOf: portFile, encoding: .utf8),
              let port = Int(str.trimmingCharacters(in: .whitespacesAndNewlines)),
              port > 0,
              let url = URL(string: "http://127.0.0.1:\(port)/api/ios-ready") else {
            return
        }
        URLSession.shared.dataTask(with: url) { [weak self] data, resp, _ in
            guard let self = self,
                  let http = resp as? HTTPURLResponse, http.statusCode == 200,
                  let data = data, !data.isEmpty else { return }
            DispatchQueue.main.async {
                guard self.pollTimer != nil else { return }
                self.pollTimer?.invalidate()
                self.pollTimer = nil
                UserDefaults.standard.set(false, forKey: Self.bootInProgressKey)
                self.serverPort = port
                self.mountWebView(port: port)
            }
        }.resume()
    }

    private func mountWebView(port: Int) {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.preferences.javaScriptCanOpenWindowsAutomatically = false
        let isPad = UIDevice.current.userInterfaceIdiom == .pad ? 1 : 0
        let iosFlag = WKUserScript(source: "window.__JX_IOS_APP__ = 1; window.__JX_IOS_IPAD__ = \(isPad);", injectionTime: .atDocumentStart, forMainFrameOnly: true)
        cfg.userContentController.addUserScript(iosFlag)

        let wv = WKWebView(frame: .zero, configuration: cfg)
        wv.translatesAutoresizingMaskIntoConstraints = false
        wv.uiDelegate = self
        wv.navigationDelegate = self
        wv.scrollView.bounces = false
        wv.scrollView.isScrollEnabled = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.isOpaque = true
        wv.backgroundColor = .black

        // Cử chỉ 3 ngón chạm đúp để mở menu gốc (Tải lại / Quản lý gói .pak)
        let menuTap = UITapGestureRecognizer(target: self, action: #selector(openNativeMenu))
        menuTap.numberOfTouchesRequired = 3
        menuTap.numberOfTapsRequired = 2
        wv.addGestureRecognizer(menuTap)

        view.insertSubview(wv, belowSubview: overlay)
        NSLayoutConstraint.activate([
            wv.topAnchor.constraint(equalTo: view.topAnchor),
            wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            wv.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        self.webView = wv

        if let url = URL(string: "http://127.0.0.1:\(port)/game.html") {
            wv.load(URLRequest(url: url))
        }
    }

    @objc private func onForeground() {
        UIApplication.shared.isIdleTimerDisabled = true
        guard serverPort > 0, let url = URL(string: "http://127.0.0.1:\(serverPort)/api/ios-ready") else { return }
        URLSession.shared.dataTask(with: url) { [weak self] _, resp, _ in
            if (resp as? HTTPURLResponse)?.statusCode != 200 {
                DispatchQueue.main.async {
                    self?.webView?.reload()
                }
            }
        }.resume()
    }

    @objc private func openNativeMenu() {
        let ac = UIAlertController(title: "VLTK Offline (iOS)", message: "Chạm đúp 3 ngón bất kỳ lúc nào để mở menu này.", preferredStyle: .actionSheet)
        if UIDevice.current.userInterfaceIdiom == .pad {
            ac.addAction(UIAlertAction(title: "Bật / Tắt cụm nút cảm ứng iPad", style: .default) { [weak self] _ in
                self?.webView?.evaluateJavaScript("window.__jxToggleIpadPad && window.__jxToggleIpadPad()")
            })
        }
        ac.addAction(UIAlertAction(title: "Mở / Đóng GM Tools", style: .default) { [weak self] _ in
            self?.webView?.evaluateJavaScript("window.__jxOpenGM && window.__jxOpenGM()")
        })
        ac.addAction(UIAlertAction(title: "Mở / Đóng Bảng F10 (Quản trị)", style: .default) { [weak self] _ in
            self?.webView?.evaluateJavaScript("window.__jxOpenF10 && window.__jxOpenF10()")
        })
        ac.addAction(UIAlertAction(title: "Tải lại trang game", style: .default) { [weak self] _ in
            self?.webView?.reload()
        })
        ac.addAction(UIAlertAction(title: "Quản lý / Cập nhật dữ liệu (.pak)", style: .default) { [weak self] _ in
            self?.onOpenDownloader?()
        })
        ac.addAction(UIAlertAction(title: "Đóng", style: .cancel))
        if let pop = ac.popoverPresentationController {
            pop.sourceView = view
            pop.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            pop.permittedArrowDirections = []
        }
        present(ac, animated: true)
    }

    // MARK: - WKNavigationDelegate

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        UIView.animate(withDuration: 0.25, animations: {
            self.overlay.alpha = 0
        }) { _ in
            self.overlay.isHidden = true
            self.spinner.stopAnimating()
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    // MARK: - WKUIDelegate

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let ac = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        ac.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(ac, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let ac = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        ac.addAction(UIAlertAction(title: "Hủy", style: .cancel) { _ in completionHandler(false) })
        ac.addAction(UIAlertAction(title: "Đồng ý", style: .default) { _ in completionHandler(true) })
        present(ac, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let ac = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        ac.addTextField { tf in tf.text = defaultText }
        ac.addAction(UIAlertAction(title: "Hủy", style: .cancel) { _ in completionHandler(nil) })
        ac.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(ac.textFields?.first?.text) })
        present(ac, animated: true)
    }
}
