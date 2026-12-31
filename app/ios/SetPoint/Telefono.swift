import UIKit
import UserNotifications

/// Lo que el juego no puede hacer solo desde una página: vibrar, avisar y dejar copia de las partidas.
enum Vibra {
  private static let suave = UIImpactFeedbackGenerator(style: .light)
  private static let media = UIImpactFeedbackGenerator(style: .medium)
  private static let fuerte = UIImpactFeedbackGenerator(style: .heavy)

  /// Un patrón en milisegundos, como el de los navegadores: vibra, calla, vibra.
  static func toca(_ patron: [Double]) {
    var cuando = 0.0
    for (i, ms) in patron.enumerated() {
      if i % 2 == 0 {
        let golpe = ms < 16 ? suave : ms < 36 ? media : fuerte, fuerza = min(1, 0.45 + ms / 90)
        DispatchQueue.main.asyncAfter(deadline: .now() + cuando) { golpe.impactOccurred(intensity: fuerza) }
      }
      cuando += ms / 1000
    }
  }
}

enum Avisos {
  private static let centro = UNUserNotificationCenter.current()

  static func permiso(_ listo: @escaping (Bool) -> Void) {
    centro.requestAuthorization(options: [.alert, .sound]) { si, _ in DispatchQueue.main.async { listo(si) } }
  }

  /// Reemplaza los que había. Con la lista vacía quedan apagados.
  static func programa(_ lista: [[String: Any]]) {
    centro.removeAllPendingNotificationRequests()
    centro.removeAllDeliveredNotifications()
    for (i, x) in lista.enumerated() {
      guard let en = x["en"] as? Double, en > 1, let titulo = x["titulo"] as? String, let texto = x["texto"] as? String else { continue }
      let aviso = UNMutableNotificationContent()
      aviso.title = titulo
      aviso.body = texto
      aviso.sound = UNNotificationSound(named: UNNotificationSoundName("golpe.wav"))
      centro.add(UNNotificationRequest(identifier: "aviso-\(i)", content: aviso, trigger: UNTimeIntervalNotificationTrigger(timeInterval: en, repeats: false)))
    }
  }
}

enum Partidas {
  private static let carpeta = URL.applicationSupportDirectory
  private static let archivo = carpeta.appending(path: "partidas.json")

  static func guarda(_ todo: [String: String]) {
    guard !todo.isEmpty, let datos = try? JSONSerialization.data(withJSONObject: todo) else { return }
    try? FileManager.default.createDirectory(at: carpeta, withIntermediateDirectories: true)
    try? datos.write(to: archivo, options: .atomic)
  }

  /// Devuelve la copia solo si el juego perdió todo lo suyo: nunca pisa una partida que ya esté.
  static var guion: String? {
    guard let datos = try? Data(contentsOf: archivo), let copia = String(data: datos, encoding: .utf8) else { return nil }
    return "try{if(!Object.keys(localStorage).some(k=>k.startsWith('setpoint'))){const g=\(copia);for(const k in g)localStorage.setItem(k,g[k])}}catch{}"
  }
}
