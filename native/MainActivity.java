package de.juliusrmx.daylo;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.getcapacitor.ServerPath;
import java.io.File;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

public class MainActivity extends BridgeActivity {
    private static final ExecutorService worker = Executors.newSingleThreadExecutor();
    private static DayloUpdates updates;

    @Override public void onCreate(Bundle state) {
        registerPlugin(DayloExport.class);
        registerPlugin(AndroidTools.class);
        try {
            if (updates==null || updates.hasPending()) {
                int version=getPackageManager().getPackageInfo(getPackageName(),0).versionCode;
                byte[] key=DayloUpdates.read(getAssets().open("daylo-key.der"),1024);
                updates=new DayloUpdates(new File(getNoBackupFilesDir(),"daylo-web"), version,key,DayloUpdates::download);
                updates.start();
            }
            if (updates.directory!=null) {
                bridgeBuilder.setServerPath(new ServerPath(ServerPath.PathType.BASE_PATH,updates.directory.getAbsolutePath()));
            }
        } catch (Exception unavailable) { updates=null; }
        super.onCreate(state);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (bridge != null) {
                    bridge.getWebView().evaluateJavascript(
                        "if(typeof dayloBack==='function'){dayloBack()}else if(history.length>1){history.back()}", null);
                }
            }
        });
    }

    void confirmStart() {
        if (updates!=null) updates.ready();
    }

    void checkUpdates(PluginCall call) {
        DayloUpdates current=updates;
        worker.execute(()->{
            try {
                String message=current.check();
                JSObject result=new JSObject();
                result.put("message",message);
                call.resolve(result);
            } catch (Exception unavailable) {
                call.reject("Update nicht verfügbar. Die aktuelle Version bleibt aktiv.");
            }
        });
    }
}
