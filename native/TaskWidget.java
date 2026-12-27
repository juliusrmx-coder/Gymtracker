package de.juliusrmx.daylo;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.text.*;
import android.text.style.StrikethroughSpan;
import android.widget.*;
import java.util.*;
import java.text.SimpleDateFormat;
import org.json.*;

public class TaskWidget extends RemoteViewsService {
    static final TimeZone BERLIN=TimeZone.getTimeZone("Europe/Berlin");
    static String today(){
        SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM-dd",Locale.GERMANY);
        fmt.setTimeZone(BERLIN);
        return fmt.format(new Date());
    }
    static JSONArray read(Context c,String key){
        try{return new JSONArray(DayloWidget.prefs(c).getString(key,"[]"));}
        catch(JSONException e){return new JSONArray();}
    }
    static Map<String,JSONObject> pending(Context c){
        Map<String,JSONObject> map=new LinkedHashMap<>();
        JSONArray entries=read(c,"pending");
        for(int i=0;i<entries.length();i++){
            JSONObject row=entries.optJSONObject(i);
            if(row!=null)map.put(row.optString("id"),row);
        }
        return map;
    }
    // Keep local changes over the incoming snapshot until the WebView confirms persistence.
    static synchronized JSONArray sync(Context c,JSONArray items,JSONArray ack){
        SharedPreferences p=DayloWidget.prefs(c);
        Map<String,JSONObject> changes=pending(c);
        Set<String> tokens=new HashSet<>();
        for(int i=0;i<ack.length();i++)tokens.add(ack.optString(i));
        changes.values().removeIf(row->tokens.contains(row.optString("token")));
        JSONArray left=new JSONArray(changes.values());
        String snapshot=items.toString();
        if(!snapshot.equals(p.getString("tasks",null))||!tokens.isEmpty()){
            p.edit().putString("tasks",snapshot).putString("pending",left.toString()).apply();
            refresh(c);
        }
        return left;
    }
    static synchronized void toggle(Context c,String id,String before){
        Map<String,JSONObject> changes=pending(c);
        JSONArray tasks=read(c,"tasks");
        for(int i=0;i<tasks.length();i++){
            JSONObject item=tasks.optJSONObject(i);
            if(!id.equals(item.optString("id")))continue;
            String done=changes.getOrDefault(id,item).optString("done");
            if(!done.equals(before)||(!done.isEmpty()&&!today().equals(done)))return;
            try{
                changes.put(id,new JSONObject().put("id",id).put("done",done.isEmpty()?today():"")
                    .put("token",UUID.randomUUID().toString()));
            }catch(JSONException bad){return;}
            DayloWidget.prefs(c).edit().putString("pending",new JSONArray(changes.values()).toString()).apply();
            break;
        }
    }
    static void refresh(Context c){
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        int[] ids=manager.getAppWidgetIds(new ComponentName(c,DayloWidget.class));
        if(ids.length>0)manager.notifyAppWidgetViewDataChanged(ids,R.id.task_list);
    }
    static RemoteViews layout(Context c,int id){
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.task_widget);
        Intent service=new Intent(c,TaskWidget.class).setData(Uri.parse("daylo:tasks/"+id));
        v.setRemoteAdapter(R.id.task_list,service);
        v.setEmptyView(R.id.task_list,R.id.empty_tasks);
        PendingIntent open=DayloWidget.launch(c,"tasks");
        v.setOnClickPendingIntent(R.id.task_card,open);
        v.setOnClickPendingIntent(R.id.task_heading,open);
        v.setOnClickPendingIntent(R.id.empty_tasks,open);
        v.setOnClickPendingIntent(R.id.task_add,DayloWidget.launch(c,"newTask"));
        int flags=PendingIntent.FLAG_UPDATE_CURRENT;
        if(Build.VERSION.SDK_INT>=31)flags|=PendingIntent.FLAG_MUTABLE;
        Intent click=new Intent(c,Click.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_NO_ANIMATION);
        v.setPendingIntentTemplate(R.id.task_list,PendingIntent.getActivity(c,id,click,flags));
        return v;
    }
    // A non-exported, no-display activity handles list taps without bringing Daylo to the front for checks.
    public static class Click extends Activity {
        @Override public void onCreate(Bundle b){
            super.onCreate(b);
            String id=getIntent().getStringExtra("toggle");
            if(b==null){
                if(id==null)startActivity(new Intent(this,MainActivity.class).setAction("daylo.OPEN")
                    .putExtra("target","tasks").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                else{
                    toggle(this,id,getIntent().getStringExtra("before"));
                    refresh(this);
                    DayloWidget.schedule(this);
                }
            }
            finish();
        }
    }
    @Override public RemoteViewsFactory onGetViewFactory(Intent intent){
        return new Rows(getApplicationContext());
    }
    static class Rows implements RemoteViewsFactory {
        final Context c;
        final List<JSONObject> visible=new ArrayList<>();
        int firstDone;
        Rows(Context c){this.c=c;}
        public void onCreate(){onDataSetChanged();}
        public void onDestroy(){visible.clear();}
        public void onDataSetChanged(){
            List<JSONObject> done=new ArrayList<>();
            visible.clear();
            Map<String,JSONObject> changes=pending(c);
            JSONArray tasks=read(c,"tasks");
            String day=today();
            for(int i=0;i<tasks.length();i++){
                JSONObject row=tasks.optJSONObject(i);
                String date=changes.getOrDefault(row.optString("id"),row).optString("done");
                if(date.isEmpty())visible.add(row);
                else if(date.equals(day))done.add(row);
            }
            firstDone=visible.size();
            visible.addAll(done);
        }
        public int getCount(){return visible.size();}
        public long getItemId(int i){return i;}
        public boolean hasStableIds(){return false;}
        public int getViewTypeCount(){return 1;}
        public RemoteViews getLoadingView(){return null;}
        public RemoteViews getViewAt(int i){
            if(i<0||i>=visible.size())return null;
            JSONObject row=visible.get(i);
            boolean checked=i>=firstDone;
            RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.task_row);
            v.setViewVisibility(R.id.completed_label,i==firstDone?0:8);
            SpannableString title=new SpannableString(row.optString("title"));
            if(checked)title.setSpan(new StrikethroughSpan(),0,title.length(),Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            v.setTextViewText(R.id.task_title,title);
            v.setTextColor(R.id.task_title,checked?0xff94a29e:0xfff7faf8);
            v.setImageViewResource(R.id.task_check,checked?R.drawable.checked_task:R.drawable.open_task);
            v.setContentDescription(R.id.task_check,checked?"Wieder öffnen":"Abhaken");
            String due=row.optString("due");
            v.setTextViewText(R.id.task_due,due.length()==10?due.substring(8)+"."+due.substring(5,7)+".":"");
            v.setOnClickFillInIntent(R.id.task_check,new Intent().putExtra("toggle",row.optString("id"))
                .putExtra("before",checked?today():""));
            v.setOnClickFillInIntent(R.id.task_text,new Intent().putExtra("open",true));
            return v;
        }
    }
}
