package vn.atuniform.baogia;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/**
 * Vỏ Android cho app AT Báo Giá: mở trang web của app (GitHub Pages) trong WebView.
 * Khi không có mạng lúc mở, dùng bản trang đóng gói sẵn trong APK (assets/www).
 */
public class MainActivity extends Activity {
    private WebView web;
    private boolean usedFallback = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setAllowFileAccess(true);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                String app = Uri.parse(BuildConfig.APP_URL).getHost();
                if (u.getHost() != null && u.getHost().equals(app)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame() && !usedFallback) {
                    usedFallback = true;
                    view.loadUrl("file:///android_asset/www/index.html");
                }
            }
        });
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(BuildConfig.APP_URL + "index.html");
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    private class Bridge {

        /** Lưu ảnh PNG (base64) vào thư mục Ảnh/AT Bao Gia; trả về Uri hoặc null. */
        private Uri writeImage(String b64, String name) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                    v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/AT Bao Gia");
                    Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) return null;
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) { os.write(bytes); }
                    return uri;
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
                    File f = new File(dir, name);
                    try (FileOutputStream os = new FileOutputStream(f)) { os.write(bytes); }
                    return Uri.fromFile(f);
                }
            } catch (Exception e) {
                return null;
            }
        }

        @JavascriptInterface
        public void saveImage(String b64, String name) {
            Uri u = writeImage(b64, name);
            runOnUiThread(() -> Toast.makeText(MainActivity.this,
                u != null ? "Đã lưu ảnh vào Ảnh/AT Bao Gia" : "Không lưu được ảnh", Toast.LENGTH_LONG).show());
        }

        @JavascriptInterface
        public void shareImage(String b64, String name) {
            Uri u = writeImage(b64, name);
            runOnUiThread(() -> {
                if (u == null || Build.VERSION.SDK_INT < 29) {
                    Toast.makeText(MainActivity.this, u != null ? "Đã lưu ảnh, mở Zalo và gửi ảnh vừa lưu" : "Không tạo được ảnh", Toast.LENGTH_LONG).show();
                    return;
                }
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("image/png");
                i.putExtra(Intent.EXTRA_STREAM, u);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(i, "Gửi ảnh báo giá"));
            });
        }
        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> startActivity(Intent.createChooser(i, "Gửi báo giá")));
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                cm.setPrimaryClip(ClipData.newPlainText("Báo giá", text));
                Toast.makeText(MainActivity.this, "Đã sao chép", Toast.LENGTH_SHORT).show();
            });
        }
    }
}
