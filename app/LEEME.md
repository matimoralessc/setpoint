# SetPoint en el teléfono

La app lleva el juego completo adentro. Abre sin internet, vibra, avisa cuando te toca jugar y guarda una copia de tus partidas.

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

## Repartirla entre amigos

Hace falta la cuenta de desarrollador de Apple, que cuesta US$99 al año. Con ella se invita por TestFlight y cada amigo la instala desde su teléfono, sin cable.

## Partidos en línea

El botón "En línea" aparece solo si la app sabe dónde está el servidor:

```
VITE_SERVIDOR=https://tu-servidor npm run app
```

## Dónde está cada cosa

- `src/nativo.ts`: lo que el juego le pide al teléfono. En el navegador no hace nada.
- `src/ui/avisos.ts`: qué dicen los avisos y a qué hora llegan.
- `app/ios/SetPoint/`: la app. Muestra el juego, le entrega sus archivos, vibra, avisa y guarda la copia.
- `app/ios/juego/`: el juego ya armado. Lo crea `npm run app` y no se sube.

En el simulador de Xcode la cancha se ve más oscura, porque el simulador no calcula las sombras. No es un error del juego.
