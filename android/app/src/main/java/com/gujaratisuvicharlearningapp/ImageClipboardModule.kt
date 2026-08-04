package com.gujaratisuvicharlearningapp

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream

class ImageClipboardModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "ImageClipboard"

  @ReactMethod
  fun copyBase64Image(base64: String, promise: Promise) {
    try {
      val bytes = Base64.decode(base64, Base64.DEFAULT)
      val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
        ?: return promise.reject("DECODE_ERR", "Failed to decode image")

      val cacheDir = File(reactContext.cacheDir, "clipboard_images")
      if (!cacheDir.exists()) cacheDir.mkdirs()

      // Untitled clipboard cache file — not used for share/download naming.
      val file = File(cacheDir, "clipboard_${System.currentTimeMillis()}.png")
      FileOutputStream(file).use { out ->
        bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, out)
      }

      val authority = "${reactContext.packageName}.fileprovider"
      val contentUri: Uri = FileProvider.getUriForFile(reactContext, authority, file)

      val clip = ClipData.newUri(reactContext.contentResolver, "Image", contentUri)
      clip.addItem(ClipData.Item(contentUri))

      val clipboard = reactContext.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
      clipboard.setPrimaryClip(ClipData.newUri(reactContext.contentResolver, "Image", contentUri))

      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("COPY_ERR", e.message, e)
    }
  }

  /** Write raw base64 image bytes to cache under an exact file name (for gallery save). */
  @ReactMethod
  fun writeBase64Image(base64: String, fileName: String, promise: Promise) {
    try {
      val safeName = File(fileName).name
      if (safeName.isBlank() || safeName != fileName) {
        return promise.reject("NAME_ERR", "Invalid file name")
      }
      val bytes = Base64.decode(base64, Base64.DEFAULT)
      if (bytes.isEmpty()) {
        return promise.reject("DECODE_ERR", "Failed to decode image")
      }
      val cacheDir = File(reactContext.cacheDir, "quote_images")
      if (!cacheDir.exists()) cacheDir.mkdirs()
      val file = File(cacheDir, safeName)
      FileOutputStream(file).use { out -> out.write(bytes) }
      promise.resolve(file.absolutePath)
    } catch (e: Exception) {
      promise.reject("WRITE_ERR", e.message, e)
    }
  }
}
