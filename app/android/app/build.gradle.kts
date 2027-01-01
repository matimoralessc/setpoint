plugins { id("com.android.application") }

// Lo que se arma va fuera del proyecto: si la carpeta está en iCloud, las copias que deja rompen el armado
layout.buildDirectory = File(System.getProperty("user.home"), ".setpoint/android")

android {
  namespace = "com.setpoint.tenis"
  compileSdk = 36
  buildToolsVersion = "37.0.0"
  defaultConfig {
    applicationId = "com.setpoint.tenis"
    minSdk = 30
    targetSdk = 36
    versionCode = (findProperty("numero") as String?)?.toInt() ?: 1
    versionName = "1.0"
  }
  buildTypes {
    release {
      isMinifyEnabled = false
      // Firma propia de este computador. Para actualizar sin perder partidas hay que armarla siempre en el mismo
      signingConfig = signingConfigs.getByName("debug")
    }
  }
  // El revisor pesa casi tanto como las herramientas. Para usarlo: ./gradlew lint
  lint { checkReleaseBuilds = false }
  buildFeatures { buildConfig = true }
  androidResources { noCompress += listOf("webp", "woff2", "mp3", "m4a", "ogg", "wav") }
}
