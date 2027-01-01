# SetPoint en el teléfono

La app lleva el juego completo adentro. Abre sin internet, vibra, avisa cuando te toca jugar y guarda una copia de tus partidas.

## Instalarla en un Android

Sirve para teléfonos con Android 11 o más nuevo.

1. Arma el instalador con `npm run android`. Hay que repetirlo cada vez que cambie el juego. Queda en `app/android/SetPoint.apk`.
2. Pásalo al teléfono y ábrelo desde su administrador de archivos.
3. La primera vez el teléfono pide permiso para instalar apps desconocidas. Dáselo solo a la app con que abriste el archivo.

Con el teléfono conectado por cable y la depuración USB activada, basta con esto:

```
adb install -r app/android/SetPoint.apk
```

Para armarlo hacen falta Java 21 y las herramientas de Android (plataforma 36 y build-tools 37.0.0). Android Studio trae ambas cosas: abre la carpeta `app/android`.

El instalador queda firmado con la llave de tu computador, `~/.android/debug.keystore`. Guarda una copia: una versión nueva solo se instala encima de la anterior si lleva la misma llave. Con otra hay que desinstalar primero, y se pierden las partidas.

Si usas `nombres.local.json`, los nombres reales quedan dentro del instalador. No lo subas a un lugar público.

Durante 2027 Google empezará a exigir, país por país, que las apps que no vienen de su tienda estén registradas. Hay una cuenta gratuita para repartir hasta a 50 teléfonos. Instalar por cable seguirá funcionando. Más en https://developer.android.com/developer-verification

## Instalarla en tu iPhone, gratis

Necesitas un Mac con Xcode, un cable y tu cuenta de Apple.

1. Arma el juego con `npm run app`. Hay que repetirlo cada vez que cambie el juego.
2. Abre `app/ios/SetPoint.xcodeproj`.
3. En Xcode, entra a Settings > Accounts y agrega tu cuenta de Apple.
4. En el proyecto SetPoint, pestaña Signing & Capabilities, elige tu nombre en Team. Si dice que el identificador está ocupado, agrégale algo al final: `com.setpoint.tenis.tunombre`.
5. Conecta el iPhone, elígelo arriba y aprieta ▶.
6. La primera vez, en el iPhone, activa Ajustes > Privacidad y seguridad > Modo de desarrollador. Después entra a Ajustes > General > VPN y gestión de dispositivos y confía en tu cuenta.

Con la cuenta gratis la app dura 7 días. Para renovarla, conecta el iPhone y aprieta ▶ de nuevo. Las partidas no se pierden.

Si no quieres que tu equipo quede escrito en el proyecto, sáltate el paso 4 y crea `app/ios/Equipo.local.xcconfig`, que no se sube:

```
DEVELOPMENT_TEAM = TUEQUIPO
PRODUCT_BUNDLE_IDENTIFIER = com.setpoint.tenis.tunombre
```

## Repartirla entre amigos con iPhone

Hace falta la cuenta de desarrollador de Apple, que cuesta US$99 al año. Con ella se invita por TestFlight y cada amigo la instala desde su teléfono, sin cable.

## Partidos en línea

El botón "En línea" aparece solo si la app sabe dónde está el servidor:

```
VITE_SERVIDOR=https://tu-servidor npm run app
VITE_SERVIDOR=https://tu-servidor npm run android
```

## Dónde está cada cosa

- `src/nativo.ts`: lo que el juego le pide al teléfono. En el navegador no hace nada.
- `src/ui/avisos.ts`: qué dicen los avisos y a qué hora llegan.
- `app/ios/SetPoint/`: la app. Muestra el juego, le entrega sus archivos, vibra, avisa y guarda la copia.
- `app/ios/juego/`: el juego ya armado. Lo crea `npm run app` y no se sube.
- `app/android/app/src/main/kotlin/`: la app de Android, que hace lo mismo que la del iPhone y además maneja el botón de volver. El juego armado queda en `assets/juego`, al lado, y tampoco se sube.

En el simulador de Xcode la cancha se ve más oscura, porque el simulador no calcula las sombras. No es un error del juego.
