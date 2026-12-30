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
    @PluginMethod public void ready(PluginCall call) {
        ((MainActivity)getActivity()).confirmStart();
        call.resolve();
    }

    @PluginMethod public void checkUpdates(PluginCall call) {
        ((MainActivity)getActivity()).checkUpdates(call);
    }

    @PluginMethod public void shareText(PluginCall call) {
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain")
            .putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
        boolean whatsapp = call.getBoolean("whatsapp", false);
        if (whatsapp) send.setPackage("com.whatsapp");
        try {
            getActivity().startActivity(whatsapp ? send : Intent.createChooser(send, "Teilen"));
            call.resolve();
        } catch (android.content.ActivityNotFoundException e) {
            call.reject("WhatsApp nicht verfügbar. Bitte über Teilen eine andere App wählen.");
        }
    }

    @PluginMethod public void writeTrip(PluginCall call) {
        if (call.getString("json") == null) {
            call.reject("Reisemappe fehlt.");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("text/html")
            .putExtra(Intent.EXTRA_TITLE, "Daylo-Reise.html");
        startActivityForResult(call, intent, "saveDocument");
    }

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
