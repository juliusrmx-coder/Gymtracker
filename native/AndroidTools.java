package de.juliusrmx.daylo;

import android.Manifest;
import android.content.*;
import android.os.Build;
import android.net.Uri;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import org.json.*;

@CapacitorPlugin(name="AndroidTools",permissions={
    @Permission(alias="alerts",strings={Manifest.permission.POST_NOTIFICATIONS})
})
public class AndroidTools extends Plugin {
    @PluginMethod public void keepDisplay(PluginCall call) {
        boolean enabled=call.getBoolean("enabled",false);
        getActivity().runOnUiThread(()->{
            // The View only holds the screen while the app window is visible.
            getBridge().getWebView().setKeepScreenOn(enabled);
            call.resolve();
        });
    }
    @PluginMethod public void sync(PluginCall call) {
        Context c=getContext();
        JSONArray pending=TaskWidget.sync(c,call.getArray("items",new JSArray()),call.getArray("ack",new JSArray()));
        DayloWidget.store(c,call.getArray("alarms",new JSArray()),call.getString("gym","Gym"),call.getString("coins",""));
        JSObject result=new JSObject();
        result.put("allowed",DayloWidget.allowed(c));
        result.put("pending",pending);
        call.resolve(result);
    }
    @PluginMethod public void enable(PluginCall call) {
        if(Build.VERSION.SDK_INT>=33 && getPermissionState("alerts")!=PermissionState.GRANTED)
            requestPermissionForAlias("alerts",call,"status");
        else status(call);
    }
    @PermissionCallback private void status(PluginCall call) {
        JSObject result=new JSObject();
        result.put("allowed",DayloWidget.allowed(getContext()));
        call.resolve(result);
    }
    private static final ExecutorService imports=Executors.newSingleThreadExecutor();
    private void readRecipe(Uri file){
        Context context=getContext().getApplicationContext();
        imports.execute(()->{
            JSObject result=new JSObject();
            try{
                if(file==null||!"content".equals(file.getScheme())||file.getAuthority()==null||
                    file.getAuthority().startsWith(context.getPackageName()+"."))throw new IOException();
                byte[] bytes=DayloUpdates.read(context.getContentResolver().openInputStream(file),1500000);
                result.put("recipeText",new String(bytes,StandardCharsets.UTF_8));
            }catch(IOException|RuntimeException invalid){
                result.put("recipeError","Datei nicht lesbar oder größer als 1,5 MB. Bitte in Rezepte über Importieren auswählen.");
            }
            new android.os.Handler(android.os.Looper.getMainLooper()).post(()->notifyListeners("inbox",result,true));
        });
    }
    @Override protected void handleOnNewIntent(Intent i){
        if(i==null)return;
        String action=i.getAction(),type=i.getType();
        boolean send=Intent.ACTION_SEND.equals(action);
        boolean json="application/json".equals(type)||"text/json".equals(type);
        JSObject out=new JSObject();
        if(json&&(send||Intent.ACTION_VIEW.equals(action))){
            Object file=send?i.getParcelableExtra(Intent.EXTRA_STREAM):i.getData();
            if(file==null&&i.getClipData()!=null&&i.getClipData().getItemCount()>0)
                file=i.getClipData().getItemAt(0).getUri();
            readRecipe(file instanceof Uri?(Uri)file:null);
            return;
        }
        if(send&&"text/plain".equals(type)){
            CharSequence text=i.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if(text==null&&i.getClipData()!=null&&i.getClipData().getItemCount()>0)
                text=i.getClipData().getItemAt(0).getText();
            if(text!=null)out.put("text",text.subSequence(0,Math.min(text.length(),8192)).toString());
        }else if("daylo.OPEN".equals(action))out.put("target",i.getStringExtra("target"));
        if(out.length()>0)notifyListeners("inbox",out,true);
    }
}
