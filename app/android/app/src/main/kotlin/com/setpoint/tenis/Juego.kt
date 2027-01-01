package com.setpoint.tenis

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Rect
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.window.OnBackInvokedDispatcher
import java.io.File
import org.json.JSONObject

/** La pantalla de la app: el juego entero, sin barras ni bordes. */
class Juego : Activity() {
  private lateinit var web: WebView
  private var esperaPermiso: Int? = null
  private var jugando = false

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(estado: Bundle?) {
    super.onCreate(estado)
    WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
    window.setDecorFitsSystemWindows(false)
    fluida()
    web = WebView(this).apply {
      setBackgroundColor(getColor(R.color.fondo))
      overScrollMode = View.OVER_SCROLL_NEVER
      isVerticalScrollBarEnabled = false
      isHorizontalScrollBarEnabled = false
      isHapticFeedbackEnabled = false
      setOnLongClickListener { true }
      settings.javaScriptEnabled = true
      settings.domStorageEnabled = true
      settings.mediaPlaybackRequiresUserGesture = false
      settings.allowFileAccess = false
      settings.allowContentAccess = false
      // El tamaño de letra del teléfono desarmaría los menús
      settings.textZoom = 100
      webViewClient = Cliente()
      addJavascriptInterface(Puente(), "SetPointApp")
      addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> bordes() }
    }
    setContentView(web)
    pantallaCompleta()
    if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { atras() }
    web.loadUrl(Archivos.INICIO)
  }

  override fun onStart() { super.onStart(); web.onResume() }
  override fun onStop() { web.onPause(); super.onStop() }
  override fun onDestroy() { web.destroy(); super.onDestroy() }
  override fun onWindowFocusChanged(si: Boolean) { super.onWindowFocusChanged(si); if (si) pantallaCompleta() }

  @Deprecated("Solo la usan los teléfonos anteriores a Android 13")
  override fun onBackPressed() = atras()

  /** El juego decide qué significa volver. Si ya está en el menú principal, la app queda de fondo. */
  private fun atras() {
    web.evaluateJavascript("!!window.setpointAtras?.()") { if (it != "true") moveTaskToBack(true) }
  }

  private fun pantallaCompleta() {
    window.insetsController?.apply {
      systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      hide(WindowInsets.Type.systemBars())
    }
  }

  /** Pide la mayor cantidad de cuadros por segundo que dé la pantalla. */
  private fun fluida() {
    val pantalla = display ?: return
    val hoy = pantalla.mode
    val mejor = pantalla.supportedModes.filter { it.physicalWidth == hoy.physicalWidth && it.physicalHeight == hoy.physicalHeight }.maxByOrNull { it.refreshRate } ?: return
    window.attributes = window.attributes.apply { preferredDisplayModeId = mejor.modeId }
  }

  /** En pleno partido los bordes son del mando: deslizar ahí no es volver atrás. */
  private fun bordes() {
    val ancho = (40 * resources.displayMetrics.density).toInt()
    web.systemGestureExclusionRects = if (jugando) listOf(Rect(0, 0, ancho, web.height), Rect(web.width - ancho, 0, web.width, web.height)) else emptyList()
  }

  private inner class Cliente : WebViewClient() {
    private val archivos = Archivos(this@Juego)
    override fun shouldInterceptRequest(vista: WebView, pide: WebResourceRequest): WebResourceResponse? = archivos.entrega(pide.url)
    override fun shouldOverrideUrlLoading(vista: WebView, pide: WebResourceRequest) = pide.url.host != Archivos.SITIO

    /** Si el teléfono cerró el juego por falta de memoria, se abre de nuevo. */
    override fun onRenderProcessGone(vista: WebView, detalle: RenderProcessGoneDetail): Boolean {
      (vista.parent as? ViewGroup)?.removeView(vista)
      recreate()
      return true
    }
  }

  /** Los mensajes de src/nativo.ts. Cada uno trae un número para devolverle su respuesta. */
  private inner class Puente {
    @JavascriptInterface
    fun envia(numero: Int, mensaje: String) {
      runOnUiThread {
        val bien = try { atiende(numero, JSONObject(mensaje)) } catch (e: Exception) { contesta(numero, "undefined"); return@runOnUiThread }
        if (bien) contesta(numero, "true")
      }
    }
  }

  private fun contesta(numero: Int, valor: String) = web.evaluateJavascript("window.setpointContesta?.($numero,$valor)", null)

  /** Devuelve false cuando la respuesta llega después. */
  private fun atiende(numero: Int, x: JSONObject): Boolean {
    when (val q = x.getString("q")) {
      "vibra" -> Vibra.toca(this, x.getJSONArray("v").let { v -> List(v.length()) { v.getDouble(it) } })
      "despierta" -> {
        jugando = x.getBoolean("si")
        if (jugando) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        bordes()
      }
      "guarda" -> Partidas.guarda(this, x.getJSONObject("todo"))
      "avisos" -> Avisos.programa(this, x.getJSONArray("lista"))
      "permiso" -> return permiso(numero)
      "comparte" -> comparte(x)
      else -> error("No conozco $q")
    }
    return true
  }

  private fun permiso(numero: Int): Boolean {
    if (Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
      contesta(numero, "${Avisos.permitidos(this)}")
    } else {
      esperaPermiso?.let { contesta(it, "false") }
      esperaPermiso = numero
      requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }
    return false
  }

  override fun onRequestPermissionsResult(codigo: Int, cuales: Array<String>, dados: IntArray) {
    super.onRequestPermissionsResult(codigo, cuales, dados)
    esperaPermiso?.let { contesta(it, "${Avisos.permitidos(this)}") }
    esperaPermiso = null
  }

  private fun comparte(x: JSONObject) {
    val letra = listOf("texto", "url").map { x.optString(it) }.filter { it.isNotEmpty() }.joinToString(" ")
    val manda = Intent(Intent.ACTION_SEND).setType("text/plain")
    if (letra.isNotEmpty()) manda.putExtra(Intent.EXTRA_TEXT, letra)
    val foto = x.optString("foto")
    if (foto.isNotEmpty()) {
      val nombre = File(x.optString("nombre").ifEmpty { "setpoint.jpg" }).name
      val archivo = File(Foto.carpeta(this).apply { mkdirs() }, nombre)
      archivo.writeBytes(Base64.decode(foto, Base64.DEFAULT))
      // La hora cambia la dirección: si no, algunas apps muestran la foto anterior
      val donde = Uri.parse("content://com.setpoint.tenis.foto/${System.currentTimeMillis()}/$nombre")
      manda.setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, donde).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      manda.clipData = ClipData.newRawUri(null, donde)
    }
    startActivity(Intent.createChooser(manda, null))
  }
}
