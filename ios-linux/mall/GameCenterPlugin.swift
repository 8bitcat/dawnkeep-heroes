import Foundation
import UIKit
import GameKit
import Capacitor

// Game Center (Dawnkeep Heroes 1.1; kopierat från Hollowmere, samma som Imperium). Ett eget Capacitor-plugin, eftersom inget färdigt finns
// för Capacitor 8. forbered.sh kopierar filen till appens Sources och lägger "GameCenterPlugin" i packageClassList.
// JS: window.Capacitor.Plugins.GameCenter (js/gamecenter.js i Dawnkeep Heroes).
//   logga in tyst        signIn()                       → { inloggad }  (visar aldrig någon ruta)
//   visa                 show()                         → loggar in med Apples ruta om spelaren inte är inloggad,
//                                                         annars Game Center-panelen
//   topplista            submitScore({ leaderboardId, score })
//   prestation           reportAchievement({ id, percent })   (banner när den blir klar)
// Spelet väntar aldrig på Game Center: alla anrop svarar direkt eller när GameKit svarat, och fel blir { ok: false }.
@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submitScore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "reportAchievement", returnType: CAPPluginReturnPromise),
    ]

    // Apples inloggningsruta sparas här och visas bara när spelaren själv trycker på GAME CENTER
    private var inloggningsVy: UIViewController?
    private var startad = false
    private var vantar: [CAPPluginCall] = []

    private var inloggad: Bool { GKLocalPlayer.local.isAuthenticated }

    private func starta() {
        if startad { return }
        startad = true
        GKLocalPlayer.local.authenticateHandler = { [weak self] vy, _ in
            guard let self = self else { return }
            self.inloggningsVy = vy
            GKAccessPoint.shared.isActive = false
            let klara = self.vantar
            self.vantar = []
            for c in klara { c.resolve(["inloggad": self.inloggad]) }
        }
    }

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.inloggad { return call.resolve(["inloggad": true]) }
            self.vantar.append(call)
            if self.startad {
                // redan startat: svara med läget nu i stället för att vänta på en hanterare som kanske inte körs igen
                self.vantar.removeAll { $0 === call }
                call.resolve(["inloggad": self.inloggad])
            } else {
                self.starta()
            }
            // svara senast efter 8 s, så att spelet aldrig väntar på GameKit
            DispatchQueue.main.asyncAfter(deadline: .now() + 8) {
                if self.vantar.contains(where: { $0 === call }) {
                    self.vantar.removeAll { $0 === call }
                    call.resolve(["inloggad": self.inloggad])
                }
            }
        }
    }

    @objc func show(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.starta()
            guard let vc = self.bridge?.viewController else { return call.resolve(["ok": false]) }
            if !self.inloggad {
                if let vy = self.inloggningsVy {
                    vc.present(vy, animated: true)
                    return call.resolve(["ok": true, "inloggning": true])
                }
                // ingen ruta från Apple (t.ex. inloggning avbruten flera gånger): skicka spelaren till Inställningar
                return call.resolve(["ok": false, "inloggad": false])
            }
            let gc = GKGameCenterViewController(state: .dashboard)
            gc.gameCenterDelegate = self
            vc.present(gc, animated: true)
            call.resolve(["ok": true])
        }
    }

    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }

    @objc func submitScore(_ call: CAPPluginCall) {
        guard let id = call.getString("leaderboardId"), let poang = call.getInt("score") else {
            return call.reject("leaderboardId och score krävs")
        }
        DispatchQueue.main.async {
            guard self.inloggad else { return call.resolve(["ok": false]) }
            GKLeaderboard.submitScore(poang, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [id]) { fel in
                call.resolve(["ok": fel == nil])
            }
        }
    }

    @objc func reportAchievement(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("id krävs") }
        let procent = min(100, max(0, call.getDouble("percent") ?? 100))
        DispatchQueue.main.async {
            guard self.inloggad else { return call.resolve(["ok": false]) }
            let a = GKAchievement(identifier: id)
            a.percentComplete = procent
            a.showsCompletionBanner = true
            GKAchievement.report([a]) { fel in
                call.resolve(["ok": fel == nil])
            }
        }
    }
}
