import UIKit
import WebKit

final class GameViewController: UIViewController, WKUIDelegate, WKNavigationDelegate {
    var onOpenDownloader: (() -> Void)?

    private var webView: WKWebView?
    private let overlay = UIView()
    private let overlayLabel = UILabel()
    private let spinner = UIActivityIndicatorView(style: .large)
    private var serverPort: Int = 0
    private var pollTimer: Timer?
    private var pollStart: TimeInterval = 0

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

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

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

        let stack = UIStackView(arrangedSubviews: [spinner, overlayLabel])
        stack.axis = .vertical
        stack.spacing = 14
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
            stack.leadingAnchor.constraint(greaterThanOrEqualTo: overlay.leadingAnchor, constant: 24),
            stack.trailingAnchor.constraint(lessThanOrEqualTo: overlay.trailingAnchor, constant: -24),
        ])
    }

    private func bootServerAndLoad() {
        guard let gameDir = Bundle.main.url(forResource: "game", withExtension: nil) else {
            overlayLabel.text = "Lỗi: không tìm thấy thư mục Resources/game trong gói IPA."
            spinner.stopAnimating()
            return
        }
        let bootScript = gameDir.appendingPathComponent("node-boot.js").path
        let docs = PakDownloader.shared.documentsDir
        let portFile = docs.appendingPathComponent("node-port.txt")
        try? FileManager.default.removeItem(at: portFile)

        NodeRunner.startEngine(
            withScript: bootScript,
            duLieuDir: PakDownloader.shared.duLieuDir.path,
            pakDir: PakDownloader.shared.paksDir.path,
            portFile: portFile.path
        )

        pollStart = Date().timeIntervalSince1970
        pollTimer?.invalidate()
        pollTimer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
            self?.checkReady(portFile: portFile)
        }
    }

    private func checkReady(portFile: URL) {
        if Date().timeIntervalSince1970 - pollStart > 35 {
            pollTimer?.invalidate()
            pollTimer = nil
            spinner.stopAnimating()
            overlayLabel.text = "Khởi động máy chủ nội bộ quá lâu. Hãy mở lại ứng dụng hoặc kiểm tra dữ liệu (.pak)."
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
