import UIKit
import WebKit

/// La pantalla de la app: el juego entero, sin barras ni bordes.
final class Juego: UIViewController, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
  private let archivos = Archivos()

  override var prefersStatusBarHidden: Bool { true }
  override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
  /// El primer deslizo desde un borde es del juego: ahí están el mando y los botones.
  override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

  override func loadView() {
    let ajustes = WKWebViewConfiguration()
    ajustes.setURLSchemeHandler(archivos, forURLScheme: Archivos.esquema)
    ajustes.mediaTypesRequiringUserActionForPlayback = []
    ajustes.allowsInlineMediaPlayback = true
    ajustes.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "setpoint")
    if let guion = Partidas.guion {
      ajustes.userContentController.addUserScript(WKUserScript(source: guion, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
    let web = WKWebView(frame: .zero, configuration: ajustes)
    web.navigationDelegate = self
    web.isOpaque = false
    web.backgroundColor = UIColor(named: "Fondo")
    web.scrollView.backgroundColor = web.backgroundColor
    web.scrollView.isScrollEnabled = false
    web.scrollView.contentInsetAdjustmentBehavior = .never
    web.allowsLinkPreview = false
    #if DEBUG
    web.isInspectable = true
    #endif
    view = web
    web.load(URLRequest(url: Archivos.inicio))
  }

  /// Si el teléfono cerró el juego por falta de memoria mientras estaba guardado, se abre de nuevo.
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

  /// Los mensajes de src/nativo.ts.
  func userContentController(_ controlador: WKUserContentController, didReceive mensaje: WKScriptMessage, replyHandler contesta: @escaping (Any?, String?) -> Void) {
    guard let x = mensaje.body as? [String: Any], let q = x["q"] as? String else { contesta(nil, "Mensaje sin nombre"); return }
    switch q {
    case "vibra": Vibra.toca(x["v"] as? [Double] ?? [])
    case "despierta": UIApplication.shared.isIdleTimerDisabled = x["si"] as? Bool ?? false
    case "guarda": Partidas.guarda(x["todo"] as? [String: String] ?? [:])
    case "avisos": Avisos.programa(x["lista"] as? [[String: Any]] ?? [])
    case "permiso": Avisos.permiso { contesta($0, nil) }; return
    case "comparte": comparte(x)
    default: contesta(nil, "No conozco \(q)"); return
    }
    contesta(true, nil)
  }

  private func comparte(_ x: [String: Any]) {
    var cosas: [Any] = []
    if let foto = x["foto"] as? String, let datos = Data(base64Encoded: foto), let imagen = UIImage(data: datos) { cosas.append(imagen) }
    if let texto = x["texto"] as? String { cosas.append(texto) }
    if let enlace = x["url"] as? String, let url = URL(string: enlace) { cosas.append(url) }
    guard !cosas.isEmpty, presentedViewController == nil else { return }
    let hoja = UIActivityViewController(activityItems: cosas, applicationActivities: nil)
    hoja.popoverPresentationController?.sourceView = view
    hoja.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY, width: 0, height: 0)
    present(hoja, animated: true)
  }
}
