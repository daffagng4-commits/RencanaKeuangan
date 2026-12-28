package id.renkeu.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/**
 * Capacitor 8 thin plugin wrapping Google Play Services ML Kit Text Recognition.
 * Returns recognized text plus normalized (0..1) bounding boxes for receipt overlay.
 */
@CapacitorPlugin(name = "ReceiptOcr")
public class ReceiptOcrPlugin extends Plugin {

    private static final int MAX_EDGE_PX = 1400;
    private TextRecognizer recognizer;

    private TextRecognizer getRecognizer() {
        if (recognizer == null) {
            recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        }
        return recognizer;
    }

    private int computeSampleSize(int rawW, int rawH) {
        int sample = 1;
        int longest = Math.max(rawW, rawH);
        while (longest / sample > MAX_EDGE_PX) {
            sample *= 2;
        }
        return sample;
    }

    private Bitmap decodeScaledBitmap(String base64Input) {
        String payload = base64Input;
        int commaIdx = payload.indexOf(',');
        if (commaIdx >= 0) {
            payload = payload.substring(commaIdx + 1);
        }
        byte[] bytes = Base64.decode(payload, Base64.DEFAULT);
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(bytes, 0, bytes.length, bounds);

        BitmapFactory.Options decodeOpts = new BitmapFactory.Options();
        decodeOpts.inSampleSize = computeSampleSize(bounds.outWidth, bounds.outHeight);
        return BitmapFactory.decodeByteArray(bytes, 0, bytes.length, decodeOpts);
    }

    private void appendBoxItem(JSArray arr, String text, Rect rect, int width, int height) {
        JSObject item = new JSObject();
        item.put("text", text != null ? text : "");
        if (rect != null) {
            JSObject box = new JSObject();
            box.put("x", Math.max(0.0, Math.min(1.0, (double) rect.left / width)));
            box.put("y", Math.max(0.0, Math.min(1.0, (double) rect.top / height)));
            box.put("w", Math.max(0.0, Math.min(1.0, (double) rect.width() / width)));
            box.put("h", Math.max(0.0, Math.min(1.0, (double) rect.height() / height)));
            item.put("box", box);
        }
        arr.put(item);
    }

    @PluginMethod
    public void recognizeReceipt(PluginCall call) {
        String imageBase64 = call.getString("imageBase64", "");
        if (imageBase64 == null || imageBase64.trim().isEmpty()) {
            call.reject("imageBase64 wajib diisi");
            return;
        }
        final Bitmap bitmap;
        try {
            bitmap = decodeScaledBitmap(imageBase64);
        } catch (Exception err) {
            call.reject("Gagal membaca gambar: " + err.getMessage());
            return;
        }
        if (bitmap == null) {
            call.reject("Bitmap tidak valid");
            return;
        }
        final int width = Math.max(1, bitmap.getWidth());
        final int height = Math.max(1, bitmap.getHeight());
        InputImage inputImage = InputImage.fromBitmap(bitmap, 0);

        getRecognizer()
            .process(inputImage)
            .addOnSuccessListener(visionText -> {
                JSArray blocksArr = new JSArray();
                for (Text.TextBlock block : visionText.getTextBlocks()) {
                    if (!block.getLines().isEmpty()) {
                        for (Text.Line line : block.getLines()) {
                            appendBoxItem(blocksArr, line.getText(), line.getBoundingBox(), width, height);
                        }
                    } else {
                        appendBoxItem(blocksArr, block.getText(), block.getBoundingBox(), width, height);
                    }
                }
                JSObject result = new JSObject();
                result.put("text", visionText.getText());
                result.put("width", width);
                result.put("height", height);
                result.put("blocks", blocksArr);
                bitmap.recycle();
                call.resolve(result);
            })
            .addOnFailureListener(err -> {
                bitmap.recycle();
                call.reject("ML Kit gagal: " + err.getMessage());
            });
    }

    @Override
    protected void handleOnDestroy() {
        if (recognizer != null) {
            recognizer.close();
            recognizer = null;
        }
        super.handleOnDestroy();
    }
}
