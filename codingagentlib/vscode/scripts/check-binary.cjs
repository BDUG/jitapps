const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
const marker=JSON.parse(fs.readFileSync(path.join(root,'bin/platform.json')));
if(marker.platform!==process.platform||marker.arch!==process.arch)throw Error('Rebuild the native worker for this platform.');
fs.accessSync(path.join(root,'bin/codingagent-worker'+(process.platform==='win32'?'.exe':'')));

if(!fs.readFileSync(path.join(root,'src/result-judge.cjs')).equals(fs.readFileSync(path.join(root,'../javascript/result-judge.js'))))throw Error('Rebuild the bundled result-judge helper before packaging.');
if(!fs.readFileSync(path.join(root,'src/guardrails.cjs')).equals(fs.readFileSync(path.join(root,'../javascript/guardrails.js'))))throw Error('Rebuild the bundled guardrails helper before packaging.');
