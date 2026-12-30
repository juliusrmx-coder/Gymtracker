import {mkdir,copyFile} from 'node:fs/promises';
export const assets = [
  'index.html','manifest.webmanifest','styles.css','daylo.css','album.css',
  'daylo.svg','icon-192.png','icon-512.png','app.js','daylo.js','sw.js',
  'shopping.js','tasks.js','household.js','album.js','economy.js',
  'island.html','morgenwald.js','backups.js','notes.js','recipes.js','leaflet.css','journey.css','leaflet.js','scenery.js','journey.js'
];
await mkdir('www',{recursive:true});
for(const name of assets)await copyFile(name,'www/'+name);
