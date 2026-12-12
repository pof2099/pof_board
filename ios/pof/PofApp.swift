import SwiftUI
import WebKit
import UIKit
import ActivityKit
import Speech
import AVFoundation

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
        ucc.add(context.coordinator, name: "dictate")
        // Auch in eingebetteten Seiten (Website-Ebene in der App) verfügbar
        let bridge = """
        window.pofNative = {
          app: 'ios', version: '1.0',
          haptic: function(k){ try { window.webkit.messageHandlers.haptic.postMessage(k || 'selection') } catch(e) {} },
          status: function(text, active){ try { window.webkit.messageHandlers.status.postMessage({text: String(text||''), active: !!active}) } catch(e) {} },
          dictate: function(cmd){ try { window.webkit.messageHandlers.dictate.postMessage(String(cmd||'start')) } catch(e) {} }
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
            if message.name == "dictate" { if (message.body as? String) == "stop" { stopDictation() } else { startDictation() }; return }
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



        // MARK: Diktat (Sprache zu Text, auf dem iPhone selbst, Deutsch)
        private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "de-DE"))
        private let audioEngine = AVAudioEngine()
        private var speechReq: SFSpeechAudioBufferRecognitionRequest?
        private var speechTask: SFSpeechRecognitionTask?
        private func sendDictation(_ text: String, final: Bool, error: String = "") {
            guard let data = try? JSONSerialization.data(withJSONObject: [text, error]), let arr = String(data: data, encoding: .utf8) else { return }
            DispatchQueue.main.async { self.webView?.evaluateJavaScript("(function(a){window.pofDictate&&window.pofDictate(a[0],\(final ? "true" : "false"),a[1])})(\(arr))", completionHandler: nil) }
        }
        private func startDictation() {
            SFSpeechRecognizer.requestAuthorization { st in
                DispatchQueue.main.async {
                    guard st == .authorized else { self.sendDictation("", final: true, error: "Spracherkennung ist nicht erlaubt (Einstellungen > pof)."); return }
                    AVAudioSession.sharedInstance().requestRecordPermission { ok in
                        DispatchQueue.main.async {
                            guard ok else { self.sendDictation("", final: true, error: "Mikrofon ist nicht erlaubt (Einstellungen > pof)."); return }
                            self.beginDictation()
                        }
                    }
                }
            }
        }
        private func beginDictation() {
            stopDictation(silent: true)
            guard let rec = recognizer, rec.isAvailable else { sendDictation("", final: true, error: "Spracherkennung gerade nicht verfügbar."); return }
            do {
                let session = AVAudioSession.sharedInstance()
                try session.setCategory(.record, mode: .measurement, options: .duckOthers)
                try session.setActive(true, options: .notifyOthersOnDeactivation)
                let req = SFSpeechAudioBufferRecognitionRequest()
                req.shouldReportPartialResults = true
                speechReq = req
                let input = audioEngine.inputNode
                let fmt = input.outputFormat(forBus: 0)
                input.removeTap(onBus: 0)
                input.installTap(onBus: 0, bufferSize: 1024, format: fmt) { buf, _ in req.append(buf) }
                audioEngine.prepare()
                try audioEngine.start()
                speechTask = rec.recognitionTask(with: req) { [weak self] res, err in
                    guard let self = self else { return }
                    if let r = res { self.sendDictation(r.bestTranscription.formattedString, final: r.isFinal) }
                    if err != nil || (res?.isFinal ?? false) { DispatchQueue.main.async { self.stopDictation(silent: true) }; if res == nil { self.sendDictation("", final: true) } }
                }
            } catch {
                sendDictation("", final: true, error: "Mikrofon konnte nicht starten.")
                stopDictation(silent: true)
            }
        }
        private func stopDictation(silent: Bool = false) {
            if audioEngine.isRunning { audioEngine.stop() }
            audioEngine.inputNode.removeTap(onBus: 0)
            speechReq?.endAudio(); speechReq = nil
            speechTask?.finish(); speechTask = nil
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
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
            if ["mailto", "tel", "sms", "facetime", "webcal"].contains(scheme) {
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
