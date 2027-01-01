import UniformTypeIdentifiers
import WebKit

/// Le entrega al juego sus propios archivos, que vienen dentro de la app: abre sin internet y no baja nada.
final class Archivos: NSObject, WKURLSchemeHandler {
  static let esquema = "setpoint"
  static let inicio = URL(string: "setpoint://localhost/index.html")!

  private let raiz = Bundle.main.bundleURL.appending(path: "juego", directoryHint: .isDirectory).standardizedFileURL
  private let cola = DispatchQueue(label: "archivos", qos: .userInitiated, attributes: .concurrent)
  private var vivas: Set<ObjectIdentifier> = []

  func webView(_ webView: WKWebView, start tarea: WKURLSchemeTask) {
    guard let url = tarea.request.url else { return }
    let quien = ObjectIdentifier(tarea), raiz = raiz
    let archivo = raiz.appending(path: url.path.isEmpty || url.path == "/" ? "index.html" : url.path).standardizedFileURL
    vivas.insert(quien)
    cola.async {
      let datos = archivo.path.hasPrefix(raiz.path) ? try? Data(contentsOf: archivo, options: .mappedIfSafe) : nil
      DispatchQueue.main.async {
        // Si el juego ya no la quiere, contestarle igual cierra la app
        guard self.vivas.remove(quien) != nil else { return }
        let cabeza = ["Content-Type": Self.tipo(archivo.pathExtension), "Content-Length": "\(datos?.count ?? 0)", "Cache-Control": "no-cache"]
        tarea.didReceive(HTTPURLResponse(url: url, statusCode: datos == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: cabeza)!)
        tarea.didReceive(datos ?? Data())
        tarea.didFinish()
      }
    }
  }

  func webView(_ webView: WKWebView, stop tarea: WKURLSchemeTask) { vivas.remove(ObjectIdentifier(tarea)) }

  private static func tipo(_ ext: String) -> String {
    switch ext {
    case "html": return "text/html; charset=utf-8"
    case "js": return "text/javascript; charset=utf-8"
    case "css": return "text/css; charset=utf-8"
    default: return UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
    }
  }
}
