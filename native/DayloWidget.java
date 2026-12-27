package de.juliusrmx.daylo;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.*;

public class DayloWidget extends AppWidgetProvider {
    public static class Gym extends DayloWidget {}
    public static class Island extends DayloWidget {}
    static final String CHANNEL="daylo_tasks";
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("daylo15",0);}
    static PendingIntent launch(Context c,String target){
        Intent i=new Intent(c,MainActivity.class).setAction("daylo.OPEN").putExtra("target",target);
        return PendingIntent.getActivity(c,target.hashCode(),i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){
        boolean gym=this instanceof Gym, island=this instanceof Island;
        for(int id:ids){
            RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.daylo_widget);
            String coins=prefs(c).getString("coins","");
            v.setTextViewText(R.id.heading,gym?prefs(c).getString("gym","Gym"):
                island?(coins.isEmpty()?"Insel":"◉ "+coins):"Aufgaben");
            if(gym||island){
                v.setImageViewResource(R.id.mark,gym?R.drawable.gym:R.drawable.island);
                v.setViewVisibility(R.id.items,8);
            }else{
                v.setViewVisibility(R.id.mark,8);
                v.setTextViewText(R.id.items,prefs(c).getString("rows","Daylo öffnen"));
            }
            v.setOnClickPendingIntent(R.id.card,launch(c,gym?"gym":island?"island":"tasks"));
            manager.updateAppWidget(id,v);
        }
    }
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle o){
        onUpdate(c,m,new int[]{id});
    }
    static boolean allowed(Context c){
        NotificationManager m=c.getSystemService(NotificationManager.class);
        if(android.os.Build.VERSION.SDK_INT>=26){
            m.createNotificationChannel(new NotificationChannel(CHANNEL,"Aufgaben",NotificationManager.IMPORTANCE_DEFAULT));
            if(m.getNotificationChannel(CHANNEL).getImportance()==0)return false;
        }
        return m.areNotificationsEnabled();
    }
    static synchronized void store(Context c,String rows,JSONArray alarms,String gym,String coins){
        SharedPreferences p=prefs(c);
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        if(!coins.equals(p.getString("coins",null))){
            p.edit().putString("coins",coins).apply();
            new Island().onUpdate(c,manager,manager.getAppWidgetIds(new ComponentName(c,Island.class)));
        }
        if(!gym.equals(p.getString("gym",null))){
            p.edit().putString("gym",gym).apply();
            new Gym().onUpdate(c,manager,manager.getAppWidgetIds(new ComponentName(c,Gym.class)));
        }
        if(!rows.equals(p.getString("rows",null))){
            p.edit().putString("rows",rows).apply();
            new DayloWidget().onUpdate(c,manager,manager.getAppWidgetIds(new ComponentName(c,DayloWidget.class)));
        }
        if(!alarms.toString().equals(p.getString("alarms",null))){
            p.edit().putString("alarms",alarms.toString()).apply();
            schedule(c);
        }
    }
    public static class Reminder extends BroadcastReceiver {
        @Override public void onReceive(Context c,Intent intent){schedule(c);}
    }
    // One alarm for the next Berlin deadline. Reconcile again after reboot and clock changes.
    static synchronized void schedule(Context c){
        AlarmManager m=c.getSystemService(AlarmManager.class);
        PendingIntent tick=PendingIntent.getBroadcast(c,0,new Intent(c,Reminder.class),PendingIntent.FLAG_IMMUTABLE);
        m.cancel(tick);
        SharedPreferences p=prefs(c);
        JSONArray rows;
        try{rows=new JSONArray(p.getString("alarms","[]"));}catch(JSONException bad){return;}
        Set<String> sent=p.getStringSet("sent",Collections.emptySet()),keep=new HashSet<>();
        SimpleDateFormat format=new SimpleDateFormat("yyyy-MM-dd'T'HH:mm",Locale.US);
        format.setTimeZone(TimeZone.getTimeZone("Europe/Berlin"));
        long now=System.currentTimeMillis(),next=Long.MAX_VALUE;
        boolean enabled=allowed(c);
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.optJSONObject(i);
            String key=row.optString("key");
            if(sent.contains(key)){keep.add(key);continue;}
            long at;
            try{at=format.parse(row.optString("time")).getTime();}catch(Exception invalid){continue;}
            if(at>now){next=Math.min(next,at);continue;}
            if(enabled){
                Notification n=new androidx.core.app.NotificationCompat.Builder(c,CHANNEL)
                    .setSmallIcon(R.drawable.gym).setContentTitle("Daylo · Erinnerung")
                    .setContentText(row.optString("title")).setVisibility(Notification.VISIBILITY_PRIVATE)
                    .setAutoCancel(true).setContentIntent(launch(c,"tasks")).build();
                try{c.getSystemService(NotificationManager.class).notify(key,15,n);keep.add(key);}
                catch(SecurityException denied){/* In-app fallback. */}
            }
        }
        for(String old:sent)if(!keep.contains(old))c.getSystemService(NotificationManager.class).cancel(old,15);
        p.edit().putStringSet("sent",keep).apply();
        if(next<Long.MAX_VALUE)m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,tick);
    }
}
