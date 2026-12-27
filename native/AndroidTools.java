package de.juliusrmx.daylo;

import android.Manifest;
import android.content.*;
import android.os.Build;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import org.json.*;

@CapacitorPlugin(name="AndroidTools",permissions={
    @Permission(alias="alerts",strings={Manifest.permission.POST_NOTIFICATIONS})
})
public class AndroidTools extends Plugin {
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
    private synchronized JSObject consume(Intent i) {
        JSObject out=new JSObject();
        if(i==null)return out;
        if(Intent.ACTION_SEND.equals(i.getAction()) && "text/plain".equals(i.getType())){
            CharSequence text=i.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if(text!=null)out.put("text",text.toString().substring(0,Math.min(text.length(),8192)));
        }else if("daylo.OPEN".equals(i.getAction()))out.put("target",i.getStringExtra("target"));
        return out;
    }
    @Override protected void handleOnNewIntent(Intent intent){
        JSObject event=consume(intent);
        if(event.length()>0)notifyListeners("inbox",event,true);
    }
}
