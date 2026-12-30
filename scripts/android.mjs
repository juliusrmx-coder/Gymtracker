import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync,writeFileSync,copyFileSync} from 'node:fs';

const cap=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'});
cap(existsSync('android/app')?'sync':'add','android');
const main='android/app/src/main/';
const java=main+'java/de/juliusrmx/daylo/';
for(const file of ['TaskWidget.java','AndroidTools.java','DayloWidget.java','MainActivity.java','DayloExport.java','DayloUpdates.java'])copyFileSync('native/'+file,java+file);
copyFileSync('native/daylo.xml',main+'res/drawable/daylo.xml');
function patch(path,fn){writeFileSync(path,fn(readFileSync(path,'utf8')))}
patch(main+'AndroidManifest.xml',s=>s.replace('allowBackup="true"','allowBackup="false" android:dataExtractionRules="@xml/daylo_backup"')
  .replace(/@mipmap\/ic_launcher(_round)?/g,'@drawable/daylo'));
const exclude=['root','file','database','sharedpref','external','device_root','device_file','device_database','device_sharedpref']
  .map(domain=>`<exclude domain="${domain}" path="."/>`).join('');
writeFileSync(main+'res/xml/daylo_backup.xml',`<data-extraction-rules><cloud-backup>${exclude}</cloud-backup><device-transfer>${exclude}</device-transfer></data-extraction-rules>`);
patch(main+'res/values/styles.xml',s=>s.replace('<item name="android:background">@drawable/splash</item>',
  '<item name="windowSplashScreenBackground">#042f26</item><item name="windowSplashScreenAnimatedIcon">@drawable/daylo</item><item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>'));
const version=JSON.parse(readFileSync('package.json')).version;
const code=Number(process.env.DAYLO_VERSION_CODE||23);
if(!Number.isSafeInteger(code)||code<1)throw Error('Ungültiger Versionscode');
patch('android/app/build.gradle',s=>s.replace(/versionCode \d+/,`versionCode ${code}`)
  .replace(/versionName "[^"]+"/,`versionName "${version}"`));
patch('android/gradle/wrapper/gradle-wrapper.properties',s=>s.replace('-all.zip','-bin.zip').replace('networkTimeout=10000\n','networkTimeout=120000\n'));
if(!readFileSync(main+'AndroidManifest.xml','utf8').includes('android:allowBackup="false"'))throw Error('Cloud-Backup ist nicht deaktiviert.');
patch('android/app/build.gradle',s=>s.includes('applicationIdSuffix ".test"')?s:
  s+'\nandroid { buildTypes { debug { applicationIdSuffix ".test"\n versionNameSuffix "-test" } } }\n');
const pub=readFileSync('native/updates.pub','utf8').split('\n').filter(l=>!l.startsWith('-')).join('');
writeFileSync(main+'assets/daylo-key.der',Buffer.from(pub,'base64'));
const widgets=[['','Aufgaben',3,2],['Gym','Gym',1,1],['Island','Insel',1,1]];
const receivers=widgets.map(([type,name,w,h])=>{
  const id='widget_'+(type.toLowerCase()||'tasks');
  writeFileSync(main+'res/xml/'+id+'.xml',`<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:initialLayout="@layout/${type?"daylo_widget":"task_widget"}" android:minWidth="${w*70-30}dp" android:minHeight="${h*70-30}dp"
    android:targetCellWidth="${w}" android:targetCellHeight="${h}" android:updatePeriodMillis="${type?0:1800000}"
    android:resizeMode="${type?'none':'horizontal|vertical'}" android:widgetCategory="home_screen"/>`);
  return `<receiver android:name=".DayloWidget${type?'$'+type:''}" android:label="Daylo · ${name}" android:exported="false">
    <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE"/></intent-filter>
    <meta-data android:name="android.appwidget.provider" android:resource="@xml/${id}"/></receiver>`;
}).join('');
patch(main+'AndroidManifest.xml',s=>s.includes('.DayloWidget')?s:s
  .replace('<application',`<uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/><application`)
  .replace('</activity>',`<intent-filter><action android:name="android.intent.action.SEND"/>
    <category android:name="android.intent.category.DEFAULT"/><data android:mimeType="text/plain"/></intent-filter></activity>
    ${receivers}<receiver android:name=".DayloWidget$Reminder" android:exported="false"><intent-filter>
    ${['BOOT_COMPLETED','TIME_SET','TIMEZONE_CHANGED','MY_PACKAGE_REPLACED'].map(a=>'<action android:name="android.intent.action.'+a+'"/>').join('')}
    </intent-filter></receiver>`));
patch(main+'AndroidManifest.xml',s=>s.includes('.TaskWidget$Click')?s:s.replace('</application>',`
  <service android:name=".TaskWidget" android:permission="android.permission.BIND_REMOTEVIEWS" android:exported="false"/>
  <activity android:name=".TaskWidget$Click" android:theme="@android:style/Theme.NoDisplay" android:taskAffinity=""
    android:excludeFromRecents="true" android:noHistory="true" android:exported="false"/>
  </application>`));
for(const file of ['layout/task_widget','layout/task_row','drawable/open_task','drawable/checked_task','layout/daylo_widget' ,'drawable/gym','drawable/island','drawable/card'])
  copyFileSync('native/'+file.split('/')[1]+'.xml',main+'res/'+file+'.xml');

// Register only recipes delivered as JSON. Ordinary shared links still use text/plain.
patch(main+'AndroidManifest.xml',s=>s.includes('android:mimeType="application/json"')?s:s.replace('</activity>',`
  <intent-filter>
    <action android:name="android.intent.action.VIEW"/>
    <category android:name="android.intent.category.DEFAULT"/>
    <data android:scheme="content"/>
    <data android:mimeType="application/json"/>
    <data android:mimeType="text/json"/>
  </intent-filter>
  <intent-filter>
    <action android:name="android.intent.action.SEND"/>
    <category android:name="android.intent.category.DEFAULT"/>
    <data android:mimeType="application/json"/>
    <data android:mimeType="text/json"/>
  </intent-filter>
</activity>`));
