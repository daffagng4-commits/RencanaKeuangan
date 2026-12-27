package id.renkeu.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.nfc.NfcAdapter;
import android.nfc.Tag;
import android.nfc.TagLostException;
import android.nfc.tech.IsoDep;
import android.nfc.tech.NfcB;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.util.Arrays;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Plugin Capacitor read-only murni untuk membaca saldo & nomor kartu uang elektronik
 * Indonesia via ISO-DEP (Mandiri e-Money, BCA Flazz, BNI TapCash, BRI Brizzi).
 * HANYA mengirim APDU SELECT AID/MF dan READ/GET PURSE — tanpa perintah tulis, debit, atau mutasi kartu.
 */
@CapacitorPlugin(name = "NfcEmoney")
public class NfcEmoneyPlugin extends Plugin implements NfcAdapter.ReaderCallback {

    private static final int READER_FLAGS =
        NfcAdapter.FLAG_READER_NFC_A |
        NfcAdapter.FLAG_READER_NFC_B |
        NfcAdapter.FLAG_READER_NFC_F |
        NfcAdapter.FLAG_READER_NFC_V |
        NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK |
        NfcAdapter.FLAG_READER_NO_PLATFORM_SOUNDS;

    private static final int PRESENCE_CHECK_DELAY_MS = 500;
    private static final long TAG_DEBOUNCE_MS = 1200L;
    private static final int ISO_DEP_TIMEOUT_MS = 2500;

    private static final String AID_EMONEY_PRIMARY = "0000000000000001";
    private static final String AID_EMONEY_ALT = "00000000000001";
    private static final String AID_FLAZZ_GEN2 = "A0000000180F0000018001";
    private static final String AID_FLAZZ_GEN1 = "A000000018000000018001";
    private static final String AID_TAPCASH_PRIMARY = "A0000000010001";
    private static final String AID_TAPCASH_CEPAS = "A000000341000101";
    private static final String AID_BRIZZI_PRIMARY = "0000010001";

    private volatile boolean wantScan = false;
    private volatile boolean scanning = false;
    private volatile long lastTagProcessedAt = 0L;
    private final AtomicBoolean inFlight = new AtomicBoolean(false);
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void isSupported(PluginCall call) {
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        JSObject ret = new JSObject();
        ret.put("supported", adapter != null);
        call.resolve(ret);
    }

    @PluginMethod
    public void isEnabled(PluginCall call) {
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        JSObject ret = new JSObject();
        ret.put("enabled", adapter != null && adapter.isEnabled());
        call.resolve(ret);
    }

    @PluginMethod
    public void openNfcSettings(PluginCall call) {
        Context ctx = getContext();
        try {
            Intent intent = new Intent(Settings.ACTION_NFC_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            call.resolve();
        } catch (Exception primaryEx) {
            try {
                Intent fallback = new Intent(Settings.ACTION_WIRELESS_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(fallback);
                call.resolve();
            } catch (Exception fallbackEx) {
                call.reject("Gagal membuka pengaturan NFC: " + fallbackEx.getLocalizedMessage(), fallbackEx);
            }
        }
    }

    private void enableReaderModeInternal(Activity activity, NfcAdapter adapter) {
        Bundle extras = new Bundle();
        extras.putInt(NfcAdapter.EXTRA_READER_PRESENCE_CHECK_DELAY, PRESENCE_CHECK_DELAY_MS);
        adapter.enableReaderMode(activity, this, READER_FLAGS, extras);
    }

    @PluginMethod
    public void startScan(PluginCall call) {
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (adapter == null) {
            call.reject("Perangkat ini tidak mendukung NFC.");
            return;
        }
        if (!adapter.isEnabled()) {
            call.reject("NFC belum aktif. Aktifkan NFC di pengaturan HP.");
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Aktivitas Android belum siap.");
            return;
        }
        wantScan = true;
        scanning = true;
        activity.runOnUiThread(() -> {
            try {
                enableReaderModeInternal(activity, adapter);
                call.resolve();
            } catch (Exception ex) {
                wantScan = false;
                scanning = false;
                call.reject("Gagal mengaktifkan pemindai NFC: " + ex.getLocalizedMessage(), ex);
            }
        });
    }

    @PluginMethod
    public void stopScan(PluginCall call) {
        wantScan = false;
        stopReaderMode();
        call.resolve();
    }

    @Override
    protected void handleOnPause() {
        // Lepas readerMode sementara tanpa menghapus wantScan agar aktif lagi saat resume.
        stopReaderMode();
        super.handleOnPause();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (!wantScan) {
            return;
        }
        Activity activity = getActivity();
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (activity == null || adapter == null || !adapter.isEnabled()) {
            return;
        }
        scanning = true;
        activity.runOnUiThread(() -> {
            if (!wantScan) {
                return;
            }
            try {
                enableReaderModeInternal(activity, adapter);
            } catch (Exception ignored) {
                scanning = false;
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        wantScan = false;
        stopReaderMode();
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    private void stopReaderMode() {
        scanning = false;
        Activity activity = getActivity();
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (activity != null && adapter != null) {
            activity.runOnUiThread(() -> {
                try {
                    adapter.disableReaderMode(activity);
                } catch (Exception ignored) {
                }
            });
        }
    }

    @Override
    public void onTagDiscovered(Tag tag) {
        if (!scanning || tag == null || executor.isShutdown()) {
            return;
        }
        long now = SystemClock.elapsedRealtime();
        if (now - lastTagProcessedAt < TAG_DEBOUNCE_MS) {
            return;
        }
        if (!inFlight.compareAndSet(false, true)) {
            return;
        }
        executor.execute(() -> {
            try {
                processTag(tag);
            } finally {
                lastTagProcessedAt = SystemClock.elapsedRealtime();
                inFlight.set(false);
            }
        });
    }

    private void processTag(Tag tag) {
        IsoDep isoDep = IsoDep.get(tag);
        if (isoDep == null) {
            emitScanError("UNSUPPORTED_CARD", "Kartu tidak dikenali. Gunakan e-Money, Flazz, TapCash, atau Brizzi.");
            return;
        }
        boolean isNfcB = (NfcB.get(tag) != null);
        try {
            isoDep.connect();
            isoDep.setTimeout(ISO_DEP_TIMEOUT_MS);

            JSObject result = null;
            if (isNfcB) {
                // BNI TapCash (CEPAS) berbasis NFC-B — baca pertama sebelum SELECT AID kartu lain.
                result = tryReadTapCash(isoDep);
                if (result == null) result = tryReadEmoney(isoDep);
                if (result == null) result = tryReadFlazz(isoDep);
                if (result == null) result = tryReadBrizzi(isoDep);
            } else {
                result = tryReadEmoney(isoDep);
                if (result == null) result = tryReadFlazz(isoDep);
                if (result == null) result = tryReadBrizzi(isoDep);
                if (result == null) result = tryReadTapCash(isoDep);
            }

            if (result != null) {
                notifyListeners("nfcCardRead", result);
            } else {
                emitScanError("UNKNOWN_CARD", "Kartu belum didukung atau data tidak terbaca. Pastikan memakai e-Money, Flazz, TapCash, atau Brizzi.");
            }
        } catch (TagLostException ex) {
            emitScanError("TAG_LOST", "Kartu tergeser terlalu cepat. Tempelkan dan tahan 1–2 detik.");
        } catch (IOException ex) {
            emitScanError("IO_ERROR", "Gagal membaca kartu. Coba tempelkan ulang dengan stabil.");
        } catch (Exception ex) {
            emitScanError("READ_ERROR", "Terjadi kesalahan saat membaca kartu NFC.");
        } finally {
            try {
                isoDep.close();
            } catch (IOException ignored) {
            }
        }
    }

    private void emitScanError(String code, String message) {
        JSObject err = new JSObject();
        err.put("code", code);
        err.put("message", message);
        notifyListeners("nfcScanError", err);
    }

    /** Kirim APDU read-only; lemparkan TagLostException bila kartu lepas, selain itu kembalikan null agar fallback lanjut. */
    private byte[] transceiveSafe(IsoDep isoDep, byte[] cmd) throws TagLostException {
        try {
            return isoDep.transceive(cmd);
        } catch (TagLostException ex) {
            throw ex;
        } catch (IOException ex) {
            return null;
        }
    }

    private byte[] selectAidSafe(IsoDep isoDep, String aidHex) throws TagLostException {
        byte[] aid = hexToBytes(aidHex);
        byte[] cmd = new byte[5 + aid.length];
        cmd[0] = 0x00;
        cmd[1] = (byte) 0xA4;
        cmd[2] = 0x04;
        cmd[3] = 0x00;
        cmd[4] = (byte) aid.length;
        System.arraycopy(aid, 0, cmd, 5, aid.length);
        return transceiveSafe(isoDep, cmd);
    }

    /** Mandiri e-Money (READ-ONLY): SELECT AID + read PAN + read balance (LE). */
    private JSObject tryReadEmoney(IsoDep isoDep) throws TagLostException {
        byte[] sel = selectAidSafe(isoDep, AID_EMONEY_PRIMARY);
        if (!isSuccess(sel)) {
            sel = selectAidSafe(isoDep, AID_EMONEY_ALT);
        }
        if (!isSuccess(sel)) {
            return null;
        }
        byte[] panResp = transceiveSafe(isoDep, hexToBytes("00B300003F"));
        byte[] balResp = transceiveSafe(isoDep, hexToBytes("00B500000A"));
        if (!isSuccess(balResp)) {
            return null;
        }
        long balance = readUInt32LE(balResp, 0);
        String rawNum = isSuccess(panResp) ? extractPanDigits(panResp, 0, 8) : "";
        return buildCardResult("emoney", "Mandiri e-Money", rawNum, balance);
    }

    /** BCA Flazz Gen 2 & Gen 1 (READ-ONLY): SELECT AID + read balance (BE) + read PAN. */
    private JSObject tryReadFlazz(IsoDep isoDep) throws TagLostException {
        byte[] sel = selectAidSafe(isoDep, AID_FLAZZ_GEN2);
        if (!isSuccess(sel)) {
            sel = selectAidSafe(isoDep, AID_FLAZZ_GEN1);
        }
        if (!isSuccess(sel)) {
            return null;
        }
        byte[] balResp = transceiveSafe(isoDep, hexToBytes("5A00000104"));
        if (!isSuccess(balResp)) {
            balResp = transceiveSafe(isoDep, hexToBytes("805C000204"));
        }
        if (!isSuccess(balResp)) {
            return null;
        }
        long balance = readUInt32BE(balResp, 0);
        byte[] panResp = transceiveSafe(isoDep, hexToBytes("5A0001010A"));
        if (!isSuccess(panResp)) {
            panResp = transceiveSafe(isoDep, hexToBytes("00B0810008"));
        }
        String rawNum = isSuccess(panResp) ? extractPanDigits(panResp, 0, 8) : "";
        return buildCardResult("flazz", "BCA Flazz", rawNum, balance);
    }

    private JSObject tryTapCashGetPurse(IsoDep isoDep) throws TagLostException {
        byte[] purse = transceiveSafe(isoDep, hexToBytes("9032030000"));
        if (!isSuccess(purse) || purse.length < 18) {
            purse = transceiveSafe(isoDep, hexToBytes("903203000000"));
        }
        if (!isSuccess(purse) || purse.length < 18) {
            return null;
        }
        long balance = readUInt24BE(purse, 2);
        String rawNum = extractPanDigits(purse, 8, 8);
        return buildCardResult("tapcash", "BNI TapCash", rawNum, balance);
    }

    /** BNI TapCash (READ-ONLY): Direct CEPAS GET PURSE lalu fallback SELECT AID CEPAS, PRIMARY, & MF. */
    private JSObject tryReadTapCash(IsoDep isoDep) throws TagLostException {
        // Langkah 1: direct CEPAS GET PURSE tanpa SELECT AID dulu (mendukung PB-2025 / 7546...)
        JSObject res = tryTapCashGetPurse(isoDep);
        if (res != null) {
            return res;
        }
        // Langkah 2: fallback SELECT AID CEPAS, PRIMARY, lalu MF 3F00
        String[] aids = new String[] { AID_TAPCASH_CEPAS, AID_TAPCASH_PRIMARY };
        for (String aid : aids) {
            byte[] sel = selectAidSafe(isoDep, aid);
            if (isSuccess(sel)) {
                res = tryTapCashGetPurse(isoDep);
                if (res != null) {
                    return res;
                }
            }
        }
        byte[] mf = transceiveSafe(isoDep, hexToBytes("00A40000023F00"));
        if (isSuccess(mf)) {
            res = tryTapCashGetPurse(isoDep);
            if (res != null) {
                return res;
            }
        }
        return null;
    }

    /** BRI Brizzi (READ-ONLY): SELECT AID / app + read card info + read balance (LE). */
    private JSObject tryReadBrizzi(IsoDep isoDep) throws TagLostException {
        byte[] sel = selectAidSafe(isoDep, AID_BRIZZI_PRIMARY);
        if (!isSuccess(sel)) {
            sel = transceiveSafe(isoDep, hexToBytes("905A00000301000000"));
        }
        if (!isSuccessOrMoreFrame(sel)) {
            return null;
        }
        byte[] infoResp = transceiveSafe(isoDep, hexToBytes("90BD0000070000000017000000"));
        byte[] balResp = transceiveSafe(isoDep, hexToBytes("90BD0000070300000004000000"));
        if (!isSuccessOrMoreFrame(balResp)) {
            balResp = transceiveSafe(isoDep, hexToBytes("906C0000010100"));
        }
        if (!isSuccessOrMoreFrame(balResp)) {
            return null;
        }
        long balance = readUInt32LE(balResp, 0);
        String rawNum = isSuccessOrMoreFrame(infoResp) ? extractPanDigits(infoResp, 0, Math.min(8, Math.max(0, infoResp.length - 2))) : "";
        return buildCardResult("brizzi", "BRI Brizzi", rawNum, balance);
    }

    private JSObject buildCardResult(String id, String brand, String rawNum, long balance) {
        String digits = rawNum == null ? "" : rawNum.replaceAll("\\D+", "");
        if (digits.length() > 16) {
            digits = digits.substring(0, 16);
        }
        String formatted = formatCardNumber(digits);
        long safeBal = Math.max(0L, balance);
        JSObject obj = new JSObject();
        obj.put("id", id);
        obj.put("brand", brand);
        obj.put("cardNumber", formatted);
        obj.put("rawNumber", digits);
        obj.put("balance", safeBal);
        return obj;
    }

    private String formatCardNumber(String digits) {
        if (digits == null || digits.isEmpty()) {
            return "—";
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < digits.length(); i++) {
            if (i > 0 && i % 4 == 0) {
                sb.append(" - ");
            }
            sb.append(digits.charAt(i));
        }
        return sb.toString();
    }

    private boolean isSuccess(byte[] resp) {
        if (resp == null || resp.length < 2) {
            return false;
        }
        int sw1 = resp[resp.length - 2] & 0xFF;
        int sw2 = resp[resp.length - 1] & 0xFF;
        return sw1 == 0x90 && sw2 == 0x00;
    }

    private boolean isSuccessOrMoreFrame(byte[] resp) {
        if (resp == null || resp.length < 2) {
            return false;
        }
        int sw1 = resp[resp.length - 2] & 0xFF;
        int sw2 = resp[resp.length - 1] & 0xFF;
        return (sw1 == 0x90 && sw2 == 0x00) || (sw1 == 0x91 && (sw2 == 0x00 || sw2 == 0xAF));
    }

    private long readUInt32LE(byte[] resp, int offset) {
        if (resp == null || resp.length - 2 < offset + 4) {
            return 0L;
        }
        return ((long) (resp[offset] & 0xFF)) |
            (((long) (resp[offset + 1] & 0xFF)) << 8) |
            (((long) (resp[offset + 2] & 0xFF)) << 16) |
            (((long) (resp[offset + 3] & 0xFF)) << 24);
    }

    private long readUInt32BE(byte[] resp, int offset) {
        if (resp == null || resp.length - 2 < offset + 4) {
            return 0L;
        }
        return (((long) (resp[offset] & 0xFF)) << 24) |
            (((long) (resp[offset + 1] & 0xFF)) << 16) |
            (((long) (resp[offset + 2] & 0xFF)) << 8) |
            ((long) (resp[offset + 3] & 0xFF));
    }

    private long readUInt24BE(byte[] resp, int offset) {
        if (resp == null || resp.length - 2 < offset + 3) {
            return 0L;
        }
        return (((long) (resp[offset] & 0xFF)) << 16) |
            (((long) (resp[offset + 1] & 0xFF)) << 8) |
            ((long) (resp[offset + 2] & 0xFF));
    }

    private String extractPanDigits(byte[] resp, int offset, int length) {
        if (resp == null || resp.length - 2 < offset + length || length <= 0) {
            return "";
        }
        byte[] slice = Arrays.copyOfRange(resp, offset, offset + length);
        String hex = bytesToHex(slice);
        String digits = hex.replaceAll("[^0-9]", "");
        return digits.length() >= 16 ? digits.substring(0, 16) : digits;
    }

    private static byte[] hexToBytes(String hex) {
        String clean = hex.replaceAll("\\s+", "").toUpperCase(Locale.ROOT);
        int len = clean.length();
        byte[] out = new byte[len / 2];
        for (int i = 0; i < len; i += 2) {
            out[i / 2] = (byte) ((Character.digit(clean.charAt(i), 16) << 4) +
                Character.digit(clean.charAt(i + 1), 16));
        }
        return out;
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format(Locale.ROOT, "%02X", b & 0xFF));
        }
        return sb.toString();
    }
}
