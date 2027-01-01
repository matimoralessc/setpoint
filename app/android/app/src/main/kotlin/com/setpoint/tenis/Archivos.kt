package com.setpoint.tenis

import android.content.Context
import android.net.Uri
import android.webkit.MimeTypeMap
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.IOException

/** Le entrega al juego sus propios archivos, que vienen dentro de la app: abre sin internet y no baja nada. */
class Archivos(private val app: Context) {
  /** Devuelve null si no es del juego: ahí solo van los partidos en línea. */
  fun entrega(url: Uri): WebResourceResponse? {
    if (url.host != SITIO) return null
    val ruta = url.path.orEmpty().trim('/').ifEmpty { "index.html" }
    return try {
      val datos = app.assets.open("juego/$ruta")
      if (ruta == "index.html") pagina(datos.use { it.readBytes() }.decodeToString()) else respuesta(ruta, 200, datos)
    } catch (e: IOException) {
      respuesta(ruta, 404, ByteArrayInputStream(ByteArray(0)))
    }
  }

  /** Las partidas guardadas vuelven antes de que parta el juego. */
  private fun pagina(html: String): WebResourceResponse {
    val guion = Partidas.guion(app)?.let { "<script>$it</script>" }.orEmpty()
    return respuesta("index.html", 200, html.replaceFirst("<head>", "<head>$guion").byteInputStream())
  }

  private fun respuesta(ruta: String, codigo: Int, datos: java.io.InputStream): WebResourceResponse {
    val ext = ruta.substringAfterLast('.', "")
    val tipo = when (ext) {
      "html" -> "text/html"
      "js" -> "text/javascript"
      "css" -> "text/css"
      else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext) ?: "application/octet-stream"
    }
    val letra = if (tipo.startsWith("text/")) "utf-8" else null
    return WebResourceResponse(tipo, letra, codigo, if (codigo == 200) "OK" else "Not Found", mapOf("Cache-Control" to "no-cache"), datos)
  }

  companion object {
    /** Dirección que Android reserva para esto: nunca sale a internet. */
    const val SITIO = "appassets.androidplatform.net"
    const val INICIO = "https://$SITIO/index.html"
  }
}
