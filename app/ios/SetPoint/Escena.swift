import UIKit

@main
final class Aplicacion: UIResponder, UIApplicationDelegate {}

final class Escena: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    guard let escena = scene as? UIWindowScene else { return }
    let ventana = UIWindow(windowScene: escena)
    ventana.rootViewController = Juego()
    ventana.makeKeyAndVisible()
    window = ventana
  }

  /// Al salir, unos segundos más para que el juego alcance a guardar y a dejar puestos los avisos.
  func sceneDidEnterBackground(_ scene: UIScene) {
    let app = UIApplication.shared
    var tarea = UIBackgroundTaskIdentifier.invalid
    let termina = { if tarea != .invalid { app.endBackgroundTask(tarea); tarea = .invalid } }
    tarea = app.beginBackgroundTask(expirationHandler: termina)
    DispatchQueue.main.asyncAfter(deadline: .now() + 3, execute: termina)
  }
}
