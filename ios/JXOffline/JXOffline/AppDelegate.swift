import UIKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let win = UIWindow(frame: UIScreen.main.bounds)
        self.window = win
        if PakDownloader.shared.isDataComplete() {
            if UserDefaults.standard.bool(forKey: GameViewController.bootInProgressKey) {
                UserDefaults.standard.set(false, forKey: GameViewController.bootInProgressKey)
                let vc = showDownloader()
                let logURL = PakDownloader.shared.documentsDir.appendingPathComponent("node-boot.log")
                let rawLog = (try? String(contentsOf: logURL, encoding: .utf8)) ?? "(Không có node-boot.log)"
                let tail = rawLog.count > 2500 ? String(rawLog.suffix(2500)) : rawLog
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
                    let ac = UIAlertController(
                        title: "Lần vào game trước bị văng",
                        message: tail,
                        preferredStyle: .alert
                    )
                    ac.addAction(UIAlertAction(title: "Copy log", style: .default) { _ in
                        UIPasteboard.general.string = rawLog
                    })
                    ac.addAction(UIAlertAction(title: "Đóng", style: .cancel))
                    vc.present(ac, animated: true)
                }
            } else {
                showGame()
            }
        } else {
            showDownloader()
        }
        win.makeKeyAndVisible()
        return true
    }

    @discardableResult
    private func showDownloader() -> DownloadViewController {
        let vc = DownloadViewController()
        vc.onEnterGame = { [weak self] in
            self?.showGame()
        }
        window?.rootViewController = vc
        return vc
    }

    private func showGame() {
        let vc = GameViewController()
        vc.onOpenDownloader = { [weak self] in
            self?.showDownloader()
        }
        window?.rootViewController = vc
    }
}
