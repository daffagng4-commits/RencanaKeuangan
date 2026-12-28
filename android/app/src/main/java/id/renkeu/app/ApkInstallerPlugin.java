package id.renkeu.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {
    private static final String ALLOWED_META_URL =
        "https://github.com/daffagng4-commits/RencanaKeuangan/releases/download/apk-latest/apk-meta.json";
    private static final int META_TIMEOUT_MS = 8000;
    private static final int META_MAX_BYTES = 65536;
    private static final int META_MAX_HOPS = 5;

    @PluginMethod
    public void fetchReleaseMeta(PluginCall call) {
        String reqUrl = call.getString("url", "");
        if (!ALLOWED_META_URL.equals(reqUrl)) {
            call.reject("URL metadata rilis tidak diizinkan", "INVALID_URL");
            return;
        }
        new Thread(() -> {
            try {
                JSObject ret = performMetaRequest(ALLOWED_META_URL);
                call.resolve(ret);
            } catch (MetaHttpException hex) {
                call.reject("HTTP " + hex.status, "HTTP_" + hex.status, hex);
            } catch (Exception ex) {
                call.reject("Gagal mengunduh metadata rilis: " + ex.getLocalizedMessage(), ex);
            }
        }).start();
    }

    private JSObject performMetaRequest(String startUrl) throws IOException, MetaHttpException {
        URL cur = new URL(startUrl);
        for (int hop = 0; hop <= META_MAX_HOPS; hop++) {
            if (!"https".equalsIgnoreCase(cur.getProtocol())) {
                throw new IOException("Redirect non-HTTPS ditolak");
            }
            HttpURLConnection conn = (HttpURLConnection) cur.openConnection();
            try {
                conn.setRequestMethod("GET");
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(META_TIMEOUT_MS);
                conn.setReadTimeout(META_TIMEOUT_MS);
                conn.setRequestProperty("Cache-Control", "no-cache");
                conn.setRequestProperty("Accept", "application/json");
                int code = conn.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    if (loc == null || loc.trim().isEmpty()) {
                        throw new MetaHttpException(code);
                    }
                    cur = new URL(cur, loc.trim());
                    continue;
                }
                if (code != 200) {
                    throw new MetaHttpException(code);
                }
                String body = readBoundedUtf8(conn.getInputStream());
                JSObject ret = new JSObject();
                ret.put("status", code);
                ret.put("body", body);
                return ret;
            } finally {
                conn.disconnect();
            }
        }
        throw new IOException("Terlalu banyak redirect metadata rilis");
    }

    private String readBoundedUtf8(InputStream in) throws IOException {
        if (in == null) return "";
        try (InputStream stream = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[4096];
            int total = 0;
            int n;
            while ((n = stream.read(buf)) != -1) {
                total += n;
                if (total > META_MAX_BYTES) {
                    throw new IOException("Respons metadata terlalu besar");
                }
                out.write(buf, 0, n);
            }
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }

    private static final class MetaHttpException extends Exception {
        final int status;
        MetaHttpException(int status) {
            super("HTTP " + status);
            this.status = status;
        }
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        boolean allowed = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            allowed = getContext().getPackageManager().canRequestPackageInstalls();
        }
        JSObject ret = new JSObject();
        ret.put("allowed", allowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        try {
            Context ctx = getContext();
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + ctx.getPackageName())
                );
            } else {
                intent = new Intent(Settings.ACTION_SECURITY_SETTINGS);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            call.resolve();
        } catch (Exception ex) {
            call.reject("Gagal membuka pengaturan izin: " + ex.getLocalizedMessage(), ex);
        }
    }

    @PluginMethod
    public void install(PluginCall call) {
        String relPath = call.getString("path");
        if (relPath == null || relPath.trim().isEmpty()) {
            call.reject("Path APK wajib diisi");
            return;
        }
        String trimmed = relPath.trim();
        if (trimmed.startsWith("/") || trimmed.startsWith("\\") || trimmed.contains("..")) {
            call.reject("Path APK tidak valid");
            return;
        }
        try {
            Context ctx = getContext();
            File cacheDir = ctx.getCacheDir().getCanonicalFile();
            File updateDir = new File(cacheDir, "rk-update").getCanonicalFile();
            File apkFile = new File(cacheDir, trimmed).getCanonicalFile();
            String allowedPrefix = updateDir.getPath() + File.separator;
            if (!apkFile.getPath().startsWith(allowedPrefix)) {
                call.reject("Path APK harus berada di dalam cache/rk-update");
                return;
            }
            if (!apkFile.getName().toLowerCase(Locale.ROOT).endsWith(".apk")) {
                call.reject("Hanya berkas .apk yang diizinkan");
                return;
            }
            if (!apkFile.exists() || !apkFile.isFile()) {
                call.reject("Berkas APK tidak ditemukan");
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
                call.reject("Izin pemasangan aplikasi belum diaktifkan");
                return;
            }
            Uri apkUri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", apkFile);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            call.resolve();
        } catch (IOException ioEx) {
            call.reject("Gagal memvalidasi path APK: " + ioEx.getLocalizedMessage(), ioEx);
        } catch (Exception ex) {
            call.reject("Gagal membuka pemasang APK: " + ex.getLocalizedMessage(), ex);
        }
    }
}
