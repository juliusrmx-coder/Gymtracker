import {mkdir,copyFile,unlink} from 'node:fs/promises';
export const assets = [
  'index.html','manifest.webmanifest','styles.css','daylo.css','album.css',
  'daylo.svg','icon-192.png','icon-512.png','app.js','daylo.js','sw.js',
  'shopping.js','tasks.js','household.js','album.js','economy.js',
  'island.html','morgenwald.js','backups.js','notes.js','recipes.js','journey.css','journey.js','private.js'
];
await mkdir('www',{recursive:true});
for(const name of assets)await copyFile(name,'www/'+name);
// Capacitor copies the entire output directory, including old generated files.
for(const retired of ['leaflet.css','leaflet.js','scenery.js']){
  try{await unlink('www/'+retired)}catch(e){if(e.code!=='ENOENT')throw e}
}
