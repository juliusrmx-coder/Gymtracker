import {assets} from './web.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash,sign,verify} from 'node:crypto';

const version=JSON.parse(readFileSync('package.json')).version;
const build=Number(/^1\.0\.0-alpha(\d+)$/.exec(version)?.[1]);
const minNative=10;
if(!Number.isSafeInteger(build)||build<minNative)throw Error('Ungültige Version');
const rows=assets.map(name=>createHash('sha256').update(readFileSync(name)).digest('hex')+' '+name);
const payload=Buffer.from([`daylo1 ${build} ${minNative}`,...rows,''].join('\n'));
const key=readFileSync(process.env.DAYLO_SIGNING_KEY||'../.daylo-signing/updates.pem');
const signature=sign('sha256',payload,key);
if(!verify('sha256',payload,readFileSync('native/updates.pub'),signature))throw Error('Falscher Schlüssel');
writeFileSync('daylo-update.txt',signature.toString('hex')+'\n'+payload);
