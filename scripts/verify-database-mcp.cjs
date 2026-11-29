'use strict';
// Independent official SDK, real stdio and HTTP; install peer outside repository.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {spawn,spawnSync}=require('node:child_process');
const {Client,StreamableHTTPClientTransport}=require('@modelcontextprotocol/client');
const {StdioClientTransport}=require('@modelcontextprotocol/client/stdio');
const root=path.resolve(__dirname,'..'),python=process.env.PYTHON||'python3';
const options={versionNegotiation:{mode:{pin:'2026-07-28'}}};
async function exercise(transport){
 const client=new Client({name:'suitedb-independent-peer',version:'1.0.0'},options);
 try{
  await client.connect(transport,{timeout:10000});
  assert.equal(client.getServerVersion().name,'SuiteDB');
  const listing=await client.listTools();assert.deepEqual(listing.tools.map(t=>t.name),['database_query']);
  const query=async args=>client.callTool({name:'database_query',arguments:{namespace:'peer',...args}});
  const search=await query({op:'search',vector:[1,0]});assert.equal(search.isError,false);assert.equal(search.structuredContent.matches[0].id,'a');
  const graph=await query({op:'traverse',id:'a'});assert.deepEqual(graph.structuredContent.ids,['a','b']);
  const edges=await query({op:'edges',source:'a'});assert.equal(edges.structuredContent.edges[0].label,'uses');
  const invalid=await query({op:'search',vector:[0,0]});assert.equal(invalid.isError,true);
  await assert.rejects(client.callTool({name:'database_write',arguments:{namespace:'peer',op:'delete',id:'a'}}));
 }finally{await client.close();}
}
(async()=>{
 const temporary=await fs.mkdtemp(path.join(os.tmpdir(),'suitedb-mcp-peer-'));let server;
 const commands=[{op:'put',namespace:'peer',id:'a',vector:[1,0]},{op:'put',namespace:'peer',id:'b',vector:[0,1]},
  {op:'link',namespace:'peer',source:'a',target:'b',label:'uses'}];
 try{
  const store=path.join(temporary,'stdio.sqlite');
  const seed=spawnSync(python,['-c',"import sys,json;from codingagentlib.python.database import Database;Database(sys.argv[1]).dispatch(json.loads(sys.argv[2]))",store,JSON.stringify({op:'batch',commands})],{cwd:root,encoding:'utf8'});
  assert.equal(seed.status,0,seed.stderr);
  await exercise(new StdioClientTransport({command:python,args:['-m','codingagentlib.python.database_mcp','--database',store],cwd:root,stderr:'pipe'}));
  server=spawn(python,['-u','-m','server','--bind','127.0.0.1','--port','0','--config',path.join(temporary,'relay.json'),
   '--server-config',path.join(temporary,'server.json'),'--search-config',path.join(temporary,'search.json'),
   '--skills-db',path.join(temporary,'skills.sqlite'),'--projects-root',path.join(temporary,'projects'),'--disable-agent','--skills-offline'],{cwd:root,stdio:['ignore','pipe','pipe']});
  let logs='';server.stderr.on('data',chunk=>logs+=chunk);
  const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Relay startup timeout: '+logs)),15000);
   server.stdout.on('data',chunk=>{logs+=chunk;const match=logs.match(/listening on 127\.0\.0\.1:(\d+)/);if(match){clearTimeout(timer);resolve(Number(match[1]));}});
   server.once('error',error=>{clearTimeout(timer);reject(error);});server.once('exit',code=>{clearTimeout(timer);reject(Error('Relay exited '+code+': '+logs));});});
  const base='http://127.0.0.1:'+port;
  const seeded=await fetch(base+'/api/database',{method:'POST',headers:{'Content-Type':'application/json','X-Architex-Request':'1'},body:JSON.stringify({op:'batch',commands})});assert.equal(seeded.status,200);
  const frames=[];
  await exercise(new StreamableHTTPClientTransport(new URL(base+'/api/database/mcp'),{requestInit:{headers:{'X-Architex-Request':'1'}},fetch:async(url,init)=>{
   if(init?.body){const frame=JSON.parse(init.body);frames.push(frame);assert.equal(frame.params._meta['io.modelcontextprotocol/protocolVersion'],'2026-07-28');}
   return fetch(url,init);
  }}));
  assert.ok(frames.some(frame=>frame.method==='server/discover'));assert.ok(!frames.some(frame=>frame.method==='initialize'));
  const version=JSON.parse(await fs.readFile(require.resolve('@modelcontextprotocol/client').replace(/dist\/index\.cjs$/,'package.json'),'utf8')).version;
  console.log(JSON.stringify({passed:true,implementation:'@modelcontextprotocol/client',version,protocol:'2026-07-28',
   checks:['stdio','HTTP','discovery','typed-tool-list','vector-search','graph-traversal','edge-query','tool-error','write-denial','per-request-metadata','no-legacy-handshake']}));
 }finally{
  if(server){server.kill('SIGTERM');await new Promise(resolve=>{if(server.exitCode!==null)resolve();else server.once('exit',resolve);});}
  await fs.rm(temporary,{recursive:true,force:true});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
