import UIKit
import WebKit

final class GameViewController: UIViewController, WKUIDelegate, WKNavigationDelegate {
    static let bootInProgressKey = "JXOffline.LastBootInProgress"
    static let maxTabs = 3
    private static let tabBarPosKey = "JXOffline.TabBarPos"
    private static let tabBarHiddenKey = "JXOffline.TabBarHidden"

    private final class TabSlot {
        let id: Int
        let webView: WKWebView
        var label: String { "Acc \(id)" }

        init(id: Int, webView: WKWebView) {
            self.id = id
            self.webView = webView
        }
    }

    var onOpenDownloader: (() -> Void)?

    private var tabs: [TabSlot] = []
    private var activeTabId: Int = 1
    private var activeTab: TabSlot? { tabs.first(where: { $0.id == activeTabId }) ?? tabs.first }

    private let tabBarContainer = UIView()
    private let tabBarStack = UIStackView()
    private var tabBarLeading: NSLayoutConstraint?
    private var tabBarTop: NSLayoutConstraint?
    private var tabBarPosRel = CGPoint(x: 0.50, y: 0.02)
    private var tabBarHidden: Bool = false
    private var panStartOrigin: CGPoint = .zero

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
        loadTabBarPrefs()
        setupTabBar()
        setupOverlay()
        bootServerAndLoad()
        NotificationCenter.default.addObserver(self, selector: #selector(onForeground), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    deinit {
        pollTimer?.invalidate()
        NotificationCenter.default.removeObserver(self)
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        applyTabBarPosition()
    }

    override func didReceiveMemoryWarning() {
        super.didReceiveMemoryWarning()
        for slot in tabs {
            slot.webView.evaluateJavaScript("window.__jxLowMemory && window.__jxLowMemory()", completionHandler: nil)
        }
    }

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    // MARK: - Tab bar (draggable JX1 dark-gold pill)

    private func loadTabBarPrefs() {
        let ud = UserDefaults.standard
        tabBarHidden = ud.bool(forKey: Self.tabBarHiddenKey)
        if let dict = ud.dictionary(forKey: Self.tabBarPosKey),
           let rx = dict["rx"] as? Double,
           let ry = dict["ry"] as? Double {
            tabBarPosRel = CGPoint(x: max(0, min(1, rx)), y: max(0, min(1, ry)))
        }
    }

    private func saveTabBarPos() {
        UserDefaults.standard.set([
            "rx": Double(tabBarPosRel.x),
            "ry": Double(tabBarPosRel.y),
        ], forKey: Self.tabBarPosKey)
    }

    private func setupTabBar() {
        tabBarContainer.translatesAutoresizingMaskIntoConstraints = false
        tabBarContainer.backgroundColor = UIColor(red: 0.07, green: 0.055, blue: 0.04, alpha: 0.86)
        tabBarContainer.layer.cornerRadius = 13
        tabBarContainer.layer.borderWidth = 1
        tabBarContainer.layer.borderColor = UIColor(red: 0.90, green: 0.72, blue: 0.32, alpha: 0.65).cgColor
        tabBarContainer.layer.masksToBounds = true
        tabBarContainer.isHidden = true

        tabBarStack.axis = .horizontal
        tabBarStack.spacing = 3
        tabBarStack.alignment = .center
        tabBarStack.isLayoutMarginsRelativeArrangement = true
        tabBarStack.layoutMargins = UIEdgeInsets(top: 2, left: 4, bottom: 2, right: 4)
        tabBarStack.translatesAutoresizingMaskIntoConstraints = false
        tabBarContainer.addSubview(tabBarStack)

        let pan = UIPanGestureRecognizer(target: self, action: #selector(onPanTabBar(_:)))
        tabBarContainer.addGestureRecognizer(pan)

        view.addSubview(tabBarContainer)
        let lead = tabBarContainer.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 16)
        let top = tabBarContainer.topAnchor.constraint(equalTo: view.topAnchor, constant: 16)
        tabBarLeading = lead
        tabBarTop = top

        NSLayoutConstraint.activate([
            lead,
            top,
            tabBarContainer.heightAnchor.constraint(equalToConstant: 26),
            tabBarStack.topAnchor.constraint(equalTo: tabBarContainer.topAnchor),
            tabBarStack.bottomAnchor.constraint(equalTo: tabBarContainer.bottomAnchor),
            tabBarStack.leadingAnchor.constraint(equalTo: tabBarContainer.leadingAnchor),
            tabBarStack.trailingAnchor.constraint(equalTo: tabBarContainer.trailingAnchor),
        ])
    }

    private func makeTabButton(title: String, active: Bool, accent: Bool = false, destructive: Bool = false) -> UIButton {
        let btn = UIButton(type: .system)
        btn.setTitle(title, for: .normal)
        btn.titleLabel?.font = .systemFont(ofSize: 11, weight: .bold)
        btn.layer.cornerRadius = 10
        btn.contentEdgeInsets = UIEdgeInsets(top: 2, left: 8, bottom: 2, right: 8)
        btn.translatesAutoresizingMaskIntoConstraints = false
        btn.heightAnchor.constraint(equalToConstant: 20).isActive = true

        if active {
            btn.setTitleColor(UIColor(red: 0.90, green: 0.72, blue: 0.32, alpha: 1.0), for: .normal)
            btn.backgroundColor = UIColor(red: 0.29, green: 0.21, blue: 0.08, alpha: 1.0)
        } else if destructive {
            btn.setTitleColor(UIColor(red: 0.95, green: 0.50, blue: 0.45, alpha: 1.0), for: .normal)
            btn.backgroundColor = .clear
            btn.contentEdgeInsets = UIEdgeInsets(top: 2, left: 6, bottom: 2, right: 6)
        } else if accent {
            btn.setTitleColor(UIColor(red: 0.90, green: 0.72, blue: 0.32, alpha: 1.0), for: .normal)
            btn.backgroundColor = UIColor(red: 0.16, green: 0.12, blue: 0.07, alpha: 0.85)
            btn.contentEdgeInsets = UIEdgeInsets(top: 2, left: 7, bottom: 2, right: 7)
        } else {
            btn.setTitleColor(UIColor(red: 0.80, green: 0.72, blue: 0.56, alpha: 1.0), for: .normal)
            btn.backgroundColor = .clear
        }
        return btn
    }

    private func rebuildTabBar() {
        for sub in tabBarStack.arrangedSubviews {
            tabBarStack.removeArrangedSubview(sub)
            sub.removeFromSuperview()
        }
        let sorted = tabs.sorted(by: { $0.id < $1.id })
        let single = sorted.count <= 1
        for slot in sorted {
            let title = single ? slot.label : "\(slot.id)"
            let btn = makeTabButton(title: title, active: slot.id == activeTabId)
            btn.tag = slot.id
            btn.addTarget(self, action: #selector(onTapSwitchTab(_:)), for: .touchUpInside)
            tabBarStack.addArrangedSubview(btn)
        }
        if sorted.count < Self.maxTabs {
            let addBtn = makeTabButton(title: "+", active: false, accent: true)
            addBtn.addTarget(self, action: #selector(onTapAddTab), for: .touchUpInside)
            tabBarStack.addArrangedSubview(addBtn)
        }
        if sorted.count > 1 {
            let closeBtn = makeTabButton(title: "✕", active: false, destructive: true)
            closeBtn.addTarget(self, action: #selector(onTapCloseTab), for: .touchUpInside)
            tabBarStack.addArrangedSubview(closeBtn)
        }
        tabBarContainer.isHidden = tabBarHidden || sorted.isEmpty
        tabBarContainer.layoutIfNeeded()
        applyTabBarPosition()
    }

    private func applyTabBarPosition() {
        guard let lead = tabBarLeading, let top = tabBarTop else { return }
        let safe = view.safeAreaLayoutGuide.layoutFrame
        guard safe.width > 0, safe.height > 0 else { return }
        let size = tabBarContainer.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
        let w = max(size.width, 44)
        let h = max(size.height, 26)
        let maxX = max(safe.minX, safe.maxX - w)
        let maxY = max(safe.minY, safe.maxY - h)
        let x = safe.minX + (maxX - safe.minX) * tabBarPosRel.x
        let y = safe.minY + (maxY - safe.minY) * tabBarPosRel.y
        lead.constant = max(safe.minX, min(maxX, x))
        top.constant = max(safe.minY, min(maxY, y))
    }

    @objc private func onPanTabBar(_ pan: UIPanGestureRecognizer) {
        guard let lead = tabBarLeading, let top = tabBarTop else { return }
        let safe = view.safeAreaLayoutGuide.layoutFrame
        let size = tabBarContainer.bounds.size
        let maxX = max(safe.minX, safe.maxX - size.width)
        let maxY = max(safe.minY, safe.maxY - size.height)
        switch pan.state {
        case .began:
            panStartOrigin = CGPoint(x: lead.constant, y: top.constant)
        case .changed:
            let d = pan.translation(in: view)
            lead.constant = max(safe.minX, min(maxX, panStartOrigin.x + d.x))
            top.constant = max(safe.minY, min(maxY, panStartOrigin.y + d.y))
        case .ended, .cancelled:
            let dx = maxX - safe.minX
            let dy = maxY - safe.minY
            tabBarPosRel = CGPoint(
                x: dx > 0 ? (lead.constant - safe.minX) / dx : 0.5,
                y: dy > 0 ? (top.constant - safe.minY) / dy : 0.02
            )
            saveTabBarPos()
        default:
            break
        }
    }

    @objc private func onTapSwitchTab(_ sender: UIButton) {
        switchToTab(id: sender.tag)
    }

    @objc private func onTapAddTab() {
        openNewTab()
    }

    @objc private func onTapCloseTab() {
        confirmCloseActiveTab()
    }

    // MARK: - Overlay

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

    // MARK: - Server boot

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
                self.createTab(slotId: 1, port: port)
            }
        }.resume()
    }

    // MARK: - Multi-tab WKWebView management

    private func makeDataStore(forSlot id: Int) -> WKWebsiteDataStore {
        if id == 1 {
            return WKWebsiteDataStore.default()
        }
        if #available(iOS 17.0, *) {
            let uuid = UUID(uuidString: "11111111-2222-4333-8444-00000000000\(id)")!
            return WKWebsiteDataStore(forIdentifier: uuid)
        }
        return WKWebsiteDataStore.nonPersistent()
    }

    @discardableResult
    private func createTab(slotId id: Int, port: Int) -> TabSlot {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = makeDataStore(forSlot: id)
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.preferences.javaScriptCanOpenWindowsAutomatically = false
        let isPad = UIDevice.current.userInterfaceIdiom == .pad ? 1 : 0
        let iosFlag = WKUserScript(
            source: "window.__JX_IOS_APP__ = 1; window.__JX_IOS_IPAD__ = \(isPad); window.__JX_IOS_TAB__ = \(id);",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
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
        wv.isHidden = false

        // Cử chỉ 3 ngón chạm đúp để mở menu gốc (Đa tab / Tải lại / Quản lý gói .pak)
        let menuTap = UITapGestureRecognizer(target: self, action: #selector(openNativeMenu))
        menuTap.numberOfTouchesRequired = 3
        menuTap.numberOfTapsRequired = 2
        wv.addGestureRecognizer(menuTap)

        view.insertSubview(wv, belowSubview: tabBarContainer)
        NSLayoutConstraint.activate([
            wv.topAnchor.constraint(equalTo: view.topAnchor),
            wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            wv.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])

        let slot = TabSlot(id: id, webView: wv)
        tabs.append(slot)
        switchToTab(id: id)

        if let url = URL(string: "http://127.0.0.1:\(port)/game.html") {
            wv.load(URLRequest(url: url))
        }
        return slot
    }

    private func openNewTab() {
        guard serverPort > 0, tabs.count < Self.maxTabs else { return }
        let used = Set(tabs.map(\.id))
        guard let nextId = (1...Self.maxTabs).first(where: { !used.contains($0) }) else { return }
        createTab(slotId: nextId, port: serverPort)
    }

    private func switchToTab(id: Int) {
        guard let target = tabs.first(where: { $0.id == id }) else { return }
        activeTabId = id
        // Giữ mọi WKWebView gắn vào view với isHidden = false để WebKit không đóng băng JS/Worker của tab nền;
        // chỉ đưa tab đang xem lên trên cùng (dưới thanh chuyển tab & overlay) và tắt GPU/âm thanh của tab ẩn.
        view.insertSubview(target.webView, belowSubview: tabBarContainer)
        for slot in tabs {
            let isActive = (slot.id == id)
            slot.webView.isHidden = false
            slot.webView.isUserInteractionEnabled = isActive
            slot.webView.evaluateJavaScript(
                "window.__jxSetTabHidden && window.__jxSetTabHidden(\(isActive ? "false" : "true"))",
                completionHandler: nil
            )
        }
        rebuildTabBar()
    }

    private func confirmCloseActiveTab() {
        guard tabs.count > 1, let slot = activeTab else { return }
        let ac = UIAlertController(
            title: "Đóng \(slot.label)?",
            message: "Tiến trình nhân vật sẽ được lưu trước khi đóng tab này.",
            preferredStyle: .alert
        )
        ac.addAction(UIAlertAction(title: "Hủy", style: .cancel))
        ac.addAction(UIAlertAction(title: "Đóng tab", style: .destructive) { [weak self] _ in
            self?.closeTab(id: slot.id)
        })
        present(ac, animated: true)
    }

    private func closeTab(id: Int) {
        guard tabs.count > 1, let idx = tabs.firstIndex(where: { $0.id == id }) else { return }
        let slot = tabs[idx]
        slot.webView.evaluateJavaScript("window.__jxSaveTab && window.__jxSaveTab()", completionHandler: nil)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { [weak self] in
            guard let self = self,
                  self.tabs.count > 1,
                  let rmIdx = self.tabs.firstIndex(where: { $0.id == id }) else { return }
            let removed = self.tabs.remove(at: rmIdx)
            removed.webView.stopLoading()
            removed.webView.removeFromSuperview()
            if self.activeTabId == id, let fallback = self.tabs.sorted(by: { $0.id < $1.id }).first {
                self.switchToTab(id: fallback.id)
            } else {
                self.rebuildTabBar()
            }
        }
    }

    // MARK: - Foreground & recovery

    @objc private func onForeground() {
        UIApplication.shared.isIdleTimerDisabled = true
        activeTab?.webView.evaluateJavaScript("window.__jxOnForeground && window.__jxOnForeground()", completionHandler: nil)
        guard serverPort > 0 else { return }
        probeServerReady(port: serverPort, attempt: 1)
    }

    private func probeServerReady(port: Int, attempt: Int) {
        guard let url = URL(string: "http://127.0.0.1:\(port)/api/ios-ready") else { return }
        URLSession.shared.dataTask(with: url) { [weak self] _, resp, _ in
            guard let self = self else { return }
            if (resp as? HTTPURLResponse)?.statusCode == 200 { return }
            if attempt < 2 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in
                    self?.probeServerReady(port: port, attempt: attempt + 1)
                }
                return
            }
            DispatchQueue.main.async {
                self.activeTab?.webView.reload()
            }
        }.resume()
    }

    @objc private func openNativeMenu() {
        let activeLabel = activeTab?.label ?? "Acc 1"
        let ac = UIAlertController(
            title: "VLTK Offline (iOS)",
            message: "Chạm đúp 3 ngón bất kỳ lúc nào để mở menu này.",
            preferredStyle: .actionSheet
        )
        if tabs.count < Self.maxTabs {
            ac.addAction(UIAlertAction(title: "Mở thêm tab Acc mới (\(tabs.count)/\(Self.maxTabs))", style: .default) { [weak self] _ in
                self?.openNewTab()
            })
        }
        for slot in tabs.sorted(by: { $0.id < $1.id }) where slot.id != activeTabId {
            ac.addAction(UIAlertAction(title: "Chuyển sang \(slot.label)", style: .default) { [weak self] _ in
                self?.switchToTab(id: slot.id)
            })
        }
        if tabs.count > 1 {
            ac.addAction(UIAlertAction(title: "Đóng tab hiện tại (\(activeLabel))", style: .destructive) { [weak self] _ in
                self?.confirmCloseActiveTab()
            })
        }
        ac.addAction(UIAlertAction(title: "\(tabBarHidden ? "Hiện" : "Ẩn") thanh chuyển Acc", style: .default) { [weak self] _ in
            guard let self = self else { return }
            self.tabBarHidden.toggle()
            UserDefaults.standard.set(self.tabBarHidden, forKey: Self.tabBarHiddenKey)
            self.tabBarContainer.isHidden = self.tabBarHidden || self.tabs.isEmpty
        })
        if UIDevice.current.userInterfaceIdiom == .pad {
            ac.addAction(UIAlertAction(title: "Bật / Tắt cụm nút cảm ứng iPad", style: .default) { [weak self] _ in
                self?.activeTab?.webView.evaluateJavaScript("window.__jxToggleIpadPad && window.__jxToggleIpadPad()")
            })
        }
        ac.addAction(UIAlertAction(title: "Mở / Đóng GM Tools", style: .default) { [weak self] _ in
            self?.activeTab?.webView.evaluateJavaScript("window.__jxOpenGM && window.__jxOpenGM()")
        })
        ac.addAction(UIAlertAction(title: "Mở / Đóng Bảng F10 (Quản trị)", style: .default) { [weak self] _ in
            self?.activeTab?.webView.evaluateJavaScript("window.__jxOpenF10 && window.__jxOpenF10()")
        })
        ac.addAction(UIAlertAction(title: "Tải lại tab hiện tại (\(activeLabel))", style: .default) { [weak self] _ in
            self?.activeTab?.webView.reload()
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
        if let slot = tabs.first(where: { $0.webView === webView }) {
            let isActive = (slot.id == activeTabId)
            slot.webView.evaluateJavaScript(
                "window.__jxSetTabHidden && window.__jxSetTabHidden(\(isActive ? "false" : "true"))",
                completionHandler: nil
            )
        }
        if !overlay.isHidden {
            UIView.animate(withDuration: 0.25, animations: {
                self.overlay.alpha = 0
            }) { _ in
                self.overlay.isHidden = true
                self.spinner.stopAnimating()
            }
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
