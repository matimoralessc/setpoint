package com.setpoint.tenis

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.MatrixCursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import java.io.File
import java.io.FileNotFoundException

/** Le pasa la foto a la app que la persona elija al compartir. Solo se puede leer lo que está en su carpeta. */
class Foto : ContentProvider() {
  override fun onCreate() = true
  override fun getType(uri: Uri) = "image/jpeg"
  private fun archivo(uri: Uri): File {
    val a = File(carpeta(context!!), File(uri.lastPathSegment.orEmpty()).name)
    return if (a.isFile) a else throw FileNotFoundException()
  }
  override fun openFile(uri: Uri, modo: String): ParcelFileDescriptor = ParcelFileDescriptor.open(archivo(uri), ParcelFileDescriptor.MODE_READ_ONLY)
  override fun query(uri: Uri, columnas: Array<String>?, donde: String?, datos: Array<String>?, orden: String?): MatrixCursor {
    val a = archivo(uri)
    val pide = columnas ?: arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
    return MatrixCursor(pide).apply { addRow(pide.map { when (it) { OpenableColumns.DISPLAY_NAME -> a.name; OpenableColumns.SIZE -> a.length(); else -> null } }) }
  }
  override fun insert(uri: Uri, x: ContentValues?) = null
  override fun delete(uri: Uri, x: String?, y: Array<String>?) = 0
  override fun update(uri: Uri, v: ContentValues?, x: String?, y: Array<String>?) = 0

  companion object { fun carpeta(app: Context) = File(app.cacheDir, "comparte") }
}
