import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync,writeFileSync,copyFileSync} from 'node:fs';

const cap=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'});
cap(existsSync('android/app')?'sync':'add','android');
const main='android/app/src/main/';
const java=main+'java/de/juliusrmx/daylo/';
for(const file of ['MainActivity.java','DayloExport.java','DayloUpdates.java'])copyFileSync('native/'+file,java+file);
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
const code=Number(process.env.DAYLO_VERSION_CODE||10);
if(!Number.isSafeInteger(code)||code<1)throw Error('Ungültiger Versionscode');
patch('android/app/build.gradle',s=>s.replace(/versionCode \d+/,`versionCode ${code}`)
  .replace(/versionName "[^"]+"/,`versionName "${version}"`));
patch('android/gradle/wrapper/gradle-wrapper.properties',s=>s.replace('-all.zip','-bin.zip').replace('networkTimeout=10000\n','networkTimeout=120000\n'));
if(!readFileSync(main+'AndroidManifest.xml','utf8').includes('android:allowBackup="false"'))throw Error('Cloud-Backup ist nicht deaktiviert.');
patch('android/app/build.gradle',s=>s.includes('applicationIdSuffix ".test"')?s:
  s+'\nandroid { buildTypes { debug { applicationIdSuffix ".test"\n versionNameSuffix "-test" } } }\n');
const pub=readFileSync('native/updates.pub','utf8').split('\n').filter(l=>!l.startsWith('-')).join('');
writeFileSync(main+'assets/daylo-key.der',Buffer.from(pub,'base64'));
