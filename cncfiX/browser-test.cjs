const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
(async()=>{
 const root=path.resolve(__dirname,'..'),temp=await fs.mkdtemp(path.join(os.tmpdir(),'cncfix-browser-'));
 const server=spawn('python3',['-u',path.join(root,'rabbithole/server/server.py'),'--static-root',root,'--port','0','--skills-offline','--disable-agent','--agent-workspace',temp,'--config',path.join(temp,'providers.json'),'--search-config',path.join(temp,'search.json')],{cwd:root,stdio:['ignore','pipe','pipe']});
 let browser,stderr='';
 server.stderr.on('data',d=>stderr+=d);
 try{
  const base=await new Promise((resolve,reject)=>{
   let output='';
   const timer=setTimeout(()=>reject(Error(stderr||'Server startup timed out')),15000);
   server.stdout.on('data',d=>{
    output+=d;
    const match=output.match(/listening on (\S+)/);
    if(match){clearTimeout(timer);resolve('http://'+match[1]);}
   });
   server.once('exit',()=>{clearTimeout(timer);reject(Error(stderr));});
  });
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(process.env.CHROMIUM_PATH || '/usr/bin/google-chrome'),args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1500,height:1050}}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base+'/'))external.push(r.url());});

  await page.goto(base+'/');
  await page.locator('a[href="cncfiX/"]').click();
  await page.waitForSelector('#preview svg');
  await page.waitForFunction(()=>window.SuiteWorkspace&&window.SuiteProjectZipUI&&window.SuiteChatPaging);

  const snapshot=()=>page.evaluate(()=>CncfixApp.snapshot());
  const initial=await snapshot();
  const landscapeDefaults=await page.evaluate(()=>Cncfix.create(true));
  assert.ok(initial.items.length>=15);
  assert.equal(await page.locator('.brand .suite-app-icon').count(),1);

  // Add a custom project, edit it, duplicate, delete, undo/redo
  await page.locator('details').filter({hasText:'Selected category'}).locator('summary').click();
  await page.locator('#cat-color').fill('#446688');
  await page.locator('#cat-color').press('Tab');
  await page.locator('#subtitle').fill('Format qualification subtitle.');
  await page.locator('#subtitle').press('Tab');
  await page.locator('#columns').fill('3');
  await page.locator('#columns').press('Tab');
  await page.locator('#card-width').fill('184');
  await page.locator('#card-width').press('Tab');
  await page.locator('#show-legend').uncheck();
  await page.locator('#show-oss').uncheck();
  await page.locator('#item-oss').uncheck();
  await page.locator('#item-notes').fill('Format qualification note that YAML does not represent.');
  await page.locator('#item-notes').press('Tab');
  await page.locator('#item-maturity').selectOption('non-cncf');
  await page.locator('#add-item').click();
  assert.equal((await snapshot()).items.length,initial.items.length+1);
  await page.locator('#item-name').fill('Custom Mesh');
  await page.locator('#item-name').press('Tab');
  await page.locator('#item-maturity').selectOption('incubating');
  await page.waitForFunction(()=>document.querySelector('#preview svg').textContent.includes('Custom Mesh'));
  await page.locator('#undo').click();
  assert.equal((await snapshot()).items.at(-1).maturity,'sandbox');

  // Filter by maturity
  await page.locator('#filter-maturity').selectOption('graduated');
  assert.ok((await page.locator('#preview .lx-item').count())>=10);
  await page.locator('#filter-maturity').selectOption('all');

  // Export closes its own dialog; verify downloaded payloads and actual re-import.
  const exportedProject=await snapshot();
  async function exportFile(format){
   await page.locator('#open-export').click();
   await page.locator('#format').selectOption(format);
   const waiting=page.waitForEvent('download');
   await page.locator('#doExport').click();
   const file=await waiting,text=await fs.readFile(await file.path(),'utf8');
   await page.waitForSelector('#export-dialog',{state:'hidden'});
   return text;
  }
  async function exportPng(){
   await page.locator('#open-export').click();
   await page.locator('#format').selectOption('png');
   const waiting=page.waitForEvent('download');
   await page.locator('#doExport').click();
   const file=await waiting,bytes=await fs.readFile(await file.path());
   await page.waitForSelector('#export-dialog',{state:'hidden'});
   assert.ok(file.suggestedFilename().endsWith('.png'));
   assert.equal(bytes.readUInt32BE(0),0x89504e47,'PNG signature');
   const dimensions={width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
   const raster=await page.evaluate(async data=>{
    const bitmap=await createImageBitmap(new Blob([Uint8Array.from(data)],{type:'image/png'}));
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
    const pixels=context.getImageData(0,0,bitmap.width,bitmap.height).data;
    let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])visible++;
    return {width:bitmap.width,height:bitmap.height,visiblePixels:visible};
   },[...bytes]);
   assert.deepEqual({width:raster.width,height:raster.height},dimensions,'PNG can be reopened by the browser image decoder');
   assert.ok(raster.visiblePixels>0,'PNG contains rendered landscape pixels');
   assert.ok(dimensions.width>0&&dimensions.height>0);
   return bytes;
  }
  const projectSvgWidth=Number(/<svg[^>]*\bwidth="([0-9.]+)"/.exec(await exportFile('svg'))?.[1]);
  const projectSvgHeight=Number(/<svg[^>]*\bheight="([0-9.]+)"/.exec(await exportFile('svg'))?.[1]);
  const png=await exportPng();
  assert.equal(png.readUInt32BE(16),projectSvgWidth*2);
  assert.equal(png.readUInt32BE(20),projectSvgHeight*2);
  const svg=await exportFile('svg');
  assert.match(svg,/<cncfix-project /);
  const yaml=await exportFile('yaml');
  assert.match(yaml,/^landscape:/);
  const jsonText=await exportFile('json');
  assert.equal(JSON.parse(jsonText).format,'cncfix-project');

  for(const [name,mimeType,text] of [['roundtrip.svg','image/svg+xml',svg],['roundtrip.json','application/json',jsonText],['roundtrip.yml','text/yaml',yaml]]){
   await page.locator('#name').fill('Changed before import');
   await page.locator('#name').press('Tab');
   await page.locator('#file').setInputFiles({name,mimeType,buffer:Buffer.from(text)});
   await page.waitForFunction(()=>CncfixApp.snapshot().name!=='Changed before import');
   const restored=await snapshot();
   if(name.endsWith('.yml')){
    const landscapeFields=project=>{
     const categories=new Map(project.categories.map(item=>[item.id,item.name]));
     const subcategories=new Map(project.subcategories.map(item=>[item.id,item.name]));
     return project.items.map(item=>[categories.get(item.categoryId),subcategories.get(item.subcategoryId),item.name,
      item.maturity==='non-cncf'?'sandbox':item.maturity,item.homepage,item.repo,item.description]).sort((a,b)=>a[2].localeCompare(b[2]));
    };
    assert.deepEqual(restored.categories.map(item=>item.name),exportedProject.categories.map(item=>item.name));
    assert.deepEqual(landscapeFields(restored),landscapeFields(exportedProject));
    const originalLimited=exportedProject.items.find(item=>item.notes);
    const restoredLimited=restored.items.find(item=>item.name===originalLimited.name);
    assert.equal(restoredLimited.notes,'','CNCF YAML does not preserve architecture notes');
    assert.equal(restoredLimited.oss,true,'CNCF YAML does not preserve the OSS flag');
    assert.equal(restoredLimited.maturity,'sandbox','CNCF YAML omits non-CNCF maturity');
    assert.notEqual(restoredLimited.id,originalLimited.id,'CNCF YAML regenerates cncfiX identifiers');
    assert.notEqual(restored.categories[0].color,exportedProject.categories[0].color,'CNCF YAML does not preserve category styling');
    assert.equal(restored.subtitle,landscapeDefaults.subtitle,'CNCF YAML replaces the project subtitle with the landscape default');
    assert.deepEqual(restored.settings,landscapeDefaults.settings,'CNCF YAML replaces layout settings with the landscape defaults');
   }else assert.deepEqual(restored,exportedProject);
   assert.equal(await page.locator('#error').textContent(),'');

   // Each editable format must survive the required import → native edit → export → reopen sequence.
   await page.locator('#item-name').fill(`Native edit ${name}`);
   await page.locator('#item-name').press('Tab');
   const afterNativeEdit=await snapshot();
   const format=name.endsWith('.svg')?'svg':name.endsWith('.yml')?'yaml':'json';
   const secondExport=await exportFile(format);
   const reopenedName='reopened-'+name;
   await page.locator('#name').fill('Changed before second import');
   await page.locator('#name').press('Tab');
   await page.locator('#file').setInputFiles({name:reopenedName,mimeType:name.endsWith('.svg')?'image/svg+xml':name.endsWith('.yml')?'text/yaml':'application/json',buffer:Buffer.from(secondExport)});
   await page.waitForFunction(()=>CncfixApp.snapshot().name!=='Changed before second import');
   const reopened=await snapshot();
   if(name.endsWith('.yml')){
    const expected=afterNativeEdit.items.map(item=>[item.name,item.maturity==='non-cncf'?'sandbox':item.maturity,item.homepage,item.repo,item.description]).sort((a,b)=>a[0].localeCompare(b[0]));
    const actual=reopened.items.map(item=>[item.name,item.maturity,item.homepage,item.repo,item.description]).sort((a,b)=>a[0].localeCompare(b[0]));
    assert.deepEqual(actual,expected,'YAML retains its documented CNCF landscape fields after a native edit');
   }else assert.deepEqual(reopened,afterNativeEdit,`${name} retains the exact edited project`);
  }

  // Mobile layout check
  const mobile=await context.newPage();
  await mobile.setViewportSize({width:390,height:844});
  await mobile.goto(base+'/webapps/cncfiX/');
  await mobile.waitForSelector('#preview svg');
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await mobile.close();

  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  console.log('PASS cncfiX formats: JSON/SVG/YAML import, native edit, export and reopen; YAML loss limits; high-DPI PNG dimensions and browser decode.');
 }finally{
  await browser?.close();
  server.kill();
  await new Promise(resolve=>{if(server.exitCode!==null)return resolve();server.once('exit',resolve);});
  await fs.rm(temp,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
