package de.juliusrmx.daylo;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "DayloExport")
public class DayloExport extends Plugin {
    @PluginMethod public void write(PluginCall call) {
        if (call.getString("json") == null) {
            call.reject("Sicherung fehlt.");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "Daylo.json"));
        startActivityForResult(call, intent, "saveDocument");
    }

    @ActivityCallback private void saveDocument(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent intent = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || intent == null || intent.getData() == null) {
            call.reject("Export abgebrochen.");
            return;
        }
        bridge.execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(intent.getData(), "wt")) {
                if (out == null) throw new IOException();
                out.write(call.getString("json").getBytes(StandardCharsets.UTF_8));
            } catch (IOException | RuntimeException error) {
                call.reject("Datei konnte nicht gespeichert werden.");
                return;
            }
            call.resolve();
        });
    }
}
