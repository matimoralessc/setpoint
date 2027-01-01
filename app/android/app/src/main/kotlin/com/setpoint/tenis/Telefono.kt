package com.setpoint.tenis

import android.content.Context
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.AtomicFile
import java.io.File
import org.json.JSONObject

/** Lo que el juego no puede hacer solo desde una página: vibrar y dejar copia de las partidas. */
object Vibra {
  /** Un patrón en milisegundos, como el de los navegadores: vibra, calla, vibra. */
  fun toca(app: Context, patron: List<Double>) {
    val motor = app.getSystemService(Vibrator::class.java)
    if (patron.isEmpty() || !motor.hasVibrator()) return
    val tiempos = LongArray(patron.size) { i -> patron[i].toLong().coerceIn(if (i % 2 == 0) 10L else 0L, 1000L) }
    val fuerzas = IntArray(patron.size) { i -> if (i % 2 == 1) 0 else if (patron[i] < 16) 110 else if (patron[i] < 36) 180 else 255 }
    val efecto = VibrationEffect.createWaveform(tiempos, fuerzas, -1)
    if (Build.VERSION.SDK_INT >= 33) motor.vibrate(efecto, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA)) else motor.vibrate(efecto)
  }
}

object Partidas {
  private fun archivo(app: Context) = AtomicFile(File(app.filesDir, "partidas.json"))

  fun guarda(app: Context, todo: JSONObject) {
    if (todo.length() == 0) return
    val a = archivo(app)
    val f = a.startWrite()
    try { f.write(todo.toString().toByteArray()); a.finishWrite(f) } catch (e: java.io.IOException) { a.failWrite(f) }
  }

  /** Devuelve la copia solo si el juego perdió todo lo suyo: nunca pisa una partida que ya esté. */
  fun guion(app: Context): String? {
    val copia = try { JSONObject(archivo(app).readFully().decodeToString()).toString() } catch (e: Exception) { return null }
    // Va dentro de una página: un "<" suelto podría cerrarle el guion
    val segura = copia.replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    return "try{if(!Object.keys(localStorage).some(k=>k.startsWith('setpoint'))){const g=$segura;for(const k in g)localStorage.setItem(k,g[k])}}catch{}"
  }
}
