import UIKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let win = UIWindow(frame: UIScreen.main.bounds)
        self.window = win
        if PakDownloader.shared.isDataComplete() {
            showGame()
        } else {
            showDownloader()
        }
        win.makeKeyAndVisible()
        return true
    }

    private func showDownloader() {
        let vc = DownloadViewController()
        vc.onEnterGame = { [weak self] in
            self?.showGame()
        }
        window?.rootViewController = vc
    }

    private func showGame() {
        let vc = GameViewController()
        vc.onOpenDownloader = { [weak self] in
            self?.showDownloader()
        }
        window?.rootViewController = vc
    }
}
