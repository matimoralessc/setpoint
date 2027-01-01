package com.setpoint.tenis

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject

/** Los avisos quedan anotados, porque al reiniciar el teléfono Android olvida las alarmas. */
class Avisos : BroadcastReceiver() {
  override fun onReceive(app: Context, que: Intent) {
    if (que.action == Intent.ACTION_BOOT_COMPLETED || que.action == Intent.ACTION_MY_PACKAGE_REPLACED) { alarmas(app); return }
    val n = que.getIntExtra("n", -1)
    val x = anotados(app).optJSONObject(n) ?: return
    muestra(app, x.getString("titulo"), x.getString("texto"))
  }

  companion object {
    private const val CANAL = "partidas"
    private const val MAXIMO = 8

    private fun libreta(app: Context) = app.getSharedPreferences("avisos", Context.MODE_PRIVATE)
    private fun anotados(app: Context) = JSONArray(libreta(app).getString("lista", "[]"))
    private fun centro(app: Context) = app.getSystemService(NotificationManager::class.java)
    fun permitidos(app: Context) = centro(app).areNotificationsEnabled()

    /** Reemplaza los que había. Con la lista vacía quedan apagados. */
    fun programa(app: Context, lista: JSONArray) {
      val ahora = System.currentTimeMillis()
      val nuevos = JSONArray()
      for (i in 0 until minOf(lista.length(), MAXIMO)) {
        val x = lista.getJSONObject(i)
        if (x.getDouble("en") > 1) nuevos.put(JSONObject().put("hora", ahora + (x.getDouble("en") * 1000).toLong()).put("titulo", x.getString("titulo")).put("texto", x.getString("texto")))
      }
      libreta(app).edit().putString("lista", nuevos.toString()).apply()
      centro(app).cancelAll()
      alarmas(app)
    }

    private fun alarmas(app: Context) {
      val reloj = app.getSystemService(AlarmManager::class.java)
      val lista = anotados(app)
      for (n in 0 until MAXIMO) {
        val toca = PendingIntent.getBroadcast(app, n, Intent(app, Avisos::class.java).putExtra("n", n), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        reloj.cancel(toca)
        val hora = lista.optJSONObject(n)?.getLong("hora") ?: continue
        if (hora > System.currentTimeMillis()) reloj.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, hora, toca)
      }
    }

    private fun muestra(app: Context, titulo: String, texto: String) {
      val centro = centro(app)
      centro.createNotificationChannel(NotificationChannel(CANAL, "Tus partidos", NotificationManager.IMPORTANCE_DEFAULT).apply {
        setSound(Uri.parse("android.resource://${app.packageName}/${R.raw.golpe}"), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build())
      })
      val abre = PendingIntent.getActivity(app, 0, Intent(app, Juego::class.java), PendingIntent.FLAG_IMMUTABLE)
      centro.notify(1, Notification.Builder(app, CANAL).setSmallIcon(R.drawable.pelota).setColor(app.getColor(R.color.fondo)).setContentTitle(titulo).setContentText(texto)
        .setStyle(Notification.BigTextStyle().bigText(texto)).setContentIntent(abre).setAutoCancel(true).build())
    }
  }
}
