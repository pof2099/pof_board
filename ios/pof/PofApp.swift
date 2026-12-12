import SwiftUI
import WebKit
import UIKit
import ActivityKit

/// pof – native Hülle um die Board-App (pof2099.github.io/pof_board).
/// Sie gibt der Web-App, was Safari nicht darf: echte Taptic-Engine-Haptik.
/// Web-Seite ruft:  window.webkit.messageHandlers.haptic.postMessage("selection")
/// Arten: selection, light, medium, heavy, soft, rigid, success, warning, error
@main
struct PofApp: App {
    var body: some Scene {
        WindowGroup {
            WebShell()
                .ignoresSafeArea()
                .background(Color.black)
                .preferredColorScheme(.dark)
                .statusBarHidden(false)
        }
    }
}

let startURL = URL(string: "https://pof2099.github.io/pof_board/")!
/// Diese Seiten bleiben in der App, alles andere öffnet Safari.
let ownHosts: Set<String> = ["pof2099.github.io", "bvsjsqdebwnfdqietxbd.supabase.co"]

struct WebShell: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let ucc = WKUserContentController()
        ucc.add(context.coordinator, name: "haptic")
        ucc.add(context.coordinator, name: "status")
        // Auch in eingebetteten Seiten (Website-Ebene in der App) verfügbar
        let bridge = """
        window.pofNative = {
          app: 'ios', version: '1.0',
          haptic: function(k){ try { window.webkit.messageHandlers.haptic.postMessage(k || 'selection') } catch(e) {} },
          status: function(text, active){ try { window.webkit.messageHandlers.status.postMessage({text: String(text||''), active: !!active}) } catch(e) {} }
        };
        document.documentElement && document.documentElement.classList.add('pof-native');
        """
        ucc.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: false))

        let cfg = WKWebViewConfiguration()
        cfg.userContentController = ucc
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.applicationNameForUserAgent = "pofApp/1.0"
        cfg.websiteDataStore = .default()   // Anmeldung bleibt gespeichert

        let wv = WKWebView(frame: .zero, configuration: cfg)
        wv.isOpaque = false
        wv.backgroundColor = .black
        wv.scrollView.backgroundColor = .black
        wv.scrollView.contentInsetAdjustmentBehavior = .never   // Seite regelt Abstände selbst (env(safe-area-inset-*))
        wv.scrollView.bounces = false
        wv.allowsBackForwardNavigationGestures = true            // Wischen vom Rand = zurück
        wv.navigationDelegate = context.coordinator
        wv.uiDelegate = context.coordinator
        if #available(iOS 16.4, *) { wv.isInspectable = true }  // Safari-Webinspektor am Mac
        context.coordinator.webView = wv
        wv.load(URLRequest(url: startURL))
        context.coordinator.observeLifecycle()
        return wv
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
        weak var webView: WKWebView?
        private let selection = UISelectionFeedbackGenerator()
        private let notify = UINotificationFeedbackGenerator()
        private var impacts: [UIImpactFeedbackGenerator.FeedbackStyle: UIImpactFeedbackGenerator] = [:]
        private var lastHaptic = Date.distantPast

        // MARK: Haptik
        func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
            if message.name == "status" { updateLive(message.body); return }
            guard message.name == "haptic" else { return }
            let kind = (message.body as? String) ?? "selection"
            let now = Date()
            if now.timeIntervalSince(lastHaptic) < 0.035 { return }   // nicht schneller als der Motor
            lastHaptic = now
            switch kind {
            case "success": notify.notificationOccurred(.success)
            case "warning": notify.notificationOccurred(.warning)
            case "error":   notify.notificationOccurred(.error)
            case "light", "medium", "heavy", "soft", "rigid":
                let style: UIImpactFeedbackGenerator.FeedbackStyle =
                    kind == "light" ? .light : kind == "medium" ? .medium : kind == "heavy" ? .heavy : kind == "soft" ? .soft : .rigid
                let g = impacts[style] ?? UIImpactFeedbackGenerator(style: style)
                impacts[style] = g
                g.impactOccurred()
                g.prepare()
            default:
                selection.selectionChanged()
                selection.prepare()
            }
        }


        // MARK: Sperrbildschirm / Dynamic Island (Live Activity)
        private var activity: Activity<PofAttributes>?
        private var lastText = ""; private var lastActive: Bool? = nil
        private func updateLive(_ body: Any) {
            guard let d = body as? [String: Any], #available(iOS 16.2, *) else { return }
            let text = String((d["text"] as? String ?? "").prefix(120)), active = d["active"] as? Bool ?? false
            if text == lastText && active == lastActive { return }
            let changedActive = active != lastActive
            lastText = text; lastActive = active
            let state = PofAttributes.ContentState(text: text.isEmpty ? "…" : text, active: active, since: changedActive || activity == nil ? Date() : (activity?.content.state.since ?? Date()))
            Task {
                if !active {
                    // Pause: Anzeige nach kurzer Zeit beenden
                    if let a = activity { await a.end(ActivityContent(state: state, staleDate: nil), dismissalPolicy: .after(Date().addingTimeInterval(60))); activity = nil }
                    return
                }
                if let a = activity { await a.update(ActivityContent(state: state, staleDate: nil)) }
                else if ActivityAuthorizationInfo().areActivitiesEnabled {
                    activity = try? Activity.request(attributes: PofAttributes(name: "Claude"), content: ActivityContent(state: state, staleDate: nil))
                }
            }
        }

        // MARK: Links: eigene Seiten in der App, fremde in Safari
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else { return decisionHandler(.allow) }
            let scheme = url.scheme?.lowercased() ?? ""
            if ["mailto", "tel", "sms", "facetime"].contains(scheme) {
                UIApplication.shared.open(url); return decisionHandler(.cancel)
            }
            if scheme == "http" || scheme == "https", let host = url.host?.lowercased(), !ownHosts.contains(host),
               action.targetFrame?.isMainFrame ?? true, action.navigationType == .linkActivated {
                UIApplication.shared.open(url); return decisionHandler(.cancel)
            }
            decisionHandler(.allow)
        }

        // target=_blank / window.open: eigene Seiten im selben Fenster, fremde in Safari
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = action.request.url {
                if let host = url.host?.lowercased(), ownHosts.contains(host) { webView.load(URLRequest(url: url)) }
                else { UIApplication.shared.open(url) }
            }
            return nil
        }

        // Kein Netz: ruhige Fehlerseite statt weißem Bildschirm, mit erneutem Versuch
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let html = """
            <html><head><meta name=viewport content='width=device-width,initial-scale=1,viewport-fit=cover'>
            <style>body{margin:0;height:100vh;display:grid;place-items:center;background:#000;color:#8a8a8a;font:15px -apple-system,system-ui}
            b{display:block;color:#ededed;font-weight:300;font-size:56px;letter-spacing:-.04em;margin-bottom:10px}
            button{margin-top:22px;background:#ededed;color:#000;border:0;border-radius:999px;padding:11px 22px;font:500 15px -apple-system}</style></head>
            <body><div style='text-align:center'><b>pof</b>Keine Verbindung.<br><button onclick="location.href='\(startURL.absoluteString)'">Nochmal versuchen</button></div></body></html>
            """
            webView.loadHTMLString(html, baseURL: nil)
        }

        // Prozess der Web-Ansicht beendet (Speicherdruck) -> neu laden statt schwarz
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

        // JS-Dialoge (confirm/alert/prompt) als native Dialoge
        func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
            present(UIAlertController(title: nil, message: message, preferredStyle: .alert), actions: [("OK", .default, { completionHandler() })], fallback: completionHandler)
        }
        func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
            present(UIAlertController(title: nil, message: message, preferredStyle: .alert),
                    actions: [("Abbrechen", .cancel, { completionHandler(false) }), ("OK", .default, { completionHandler(true) })],
                    fallback: { completionHandler(false) })
        }
        func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
            let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
            a.addTextField { $0.text = defaultText }
            present(a, actions: [("Abbrechen", .cancel, { completionHandler(nil) }), ("OK", .default, { completionHandler(a.textFields?.first?.text) })],
                    fallback: { completionHandler(nil) })
        }
        private func present(_ a: UIAlertController, actions: [(String, UIAlertAction.Style, () -> Void)], fallback: @escaping () -> Void) {
            for (t, s, f) in actions { a.addAction(UIAlertAction(title: t, style: s) { _ in f() }) }
            guard let root = UIApplication.shared.connectedScenes.compactMap({ ($0 as? UIWindowScene)?.keyWindow }).first?.rootViewController else { fallback(); return }
            var top = root; while let p = top.presentedViewController { top = p }
            top.present(a, animated: true)
        }

        // Zurück aus dem Hintergrund: Haptik-Motor vorwärmen
        func observeLifecycle() {
            NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
                self?.selection.prepare()
            }
        }
    }
}
