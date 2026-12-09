'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const context=await browser.newContext(),page=await context.newPage();
  const base=process.env.BASE_URL||'http://127.0.0.1:8000';
  await page.goto(base+'/webapps/sketchiX/');
  await page.waitForFunction(()=>window.SketchixIO&&window.Sketchix);
  await page.locator('#suite-export-target').selectOption('computer');
  for(const format of ['json','drawio','svg','sysml','puml','pptx','vsdx']){
   const bytes=Buffer.from(await page.evaluate(async format=>{
    const body=await SketchixIO.exportFile(format,Sketchix.starter());
    return Array.from(body instanceof Blob?new Uint8Array(await body.arrayBuffer()):new TextEncoder().encode(body));
   },format));
   assert.ok(bytes.length>100,format+' fixture');
   await page.evaluate(()=>document.querySelector('#warnings').textContent='No imports yet.');
   await page.locator('#file').setInputFiles({name:'fixture.'+format,mimeType:'application/octet-stream',buffer:bytes});
   await page.waitForFunction(()=>document.querySelector('#warnings').textContent!=='No imports yet.');
   await page.locator('#layers [data-node="start"]').click();
   await page.locator('#label').fill('Native edit '+format);
   await page.waitForFunction(format=>model.nodes.find(node=>node.id==='start')?.label==='Native edit '+format,format);
   const expected=await page.evaluate(()=>JSON.stringify(model));
   await page.locator('#exportFormat').selectOption(format);
   const downloading=page.waitForEvent('download');
   await page.locator('#export').click();
   const download=await downloading,exported=await fs.readFile(await download.path());
   await page.evaluate(()=>document.querySelector('#warnings').textContent='No imports yet.');
   await page.locator('#file').setInputFiles({name:'edited.'+format,mimeType:'application/octet-stream',buffer:exported});
   await page.waitForFunction(()=>document.querySelector('#warnings').textContent!=='No imports yet.');
   assert.equal(await page.evaluate(()=>JSON.stringify(model)),expected,format+' native edit/export/reopen');
  }
  for(const kind of ['sketch','shape']){
   const artwork=await context.newPage();
   await artwork.goto(base+'/webapps/sketchiX/'+kind+'.html');
   await artwork.waitForFunction(()=>window.SketchixArtworkEditor&&window.SketchixArtwork);
   await artwork.locator('#suite-export-target').selectOption('computer');
   const fixture=await artwork.evaluate(kind=>{
    const doc=SketchixArtwork.starter(kind);
    doc.elements.push(SketchixArtwork.element('rect',[{x:10,y:10},{x:110,y:80}],{id:'red-rectangle',fill:'#ff0000'}));
    return JSON.stringify(SketchixArtwork.validate(doc,kind));
   },kind);
   await artwork.locator('#file').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(fixture)});
   await artwork.waitForFunction(()=>document.querySelector('#toast').textContent.startsWith('Artwork imported'));
   await artwork.locator('#name').fill('Native edit '+kind);
   await artwork.locator('#name').dispatchEvent('change');
   const expected=await artwork.evaluate(()=>JSON.stringify(SketchixArtworkEditor.snapshot()));
   const backupEvent=artwork.waitForEvent('download');
   await artwork.locator('#backup').click();
   const backup=await fs.readFile(await (await backupEvent).path());
   await artwork.locator('#file').setInputFiles({name:'edited.json',mimeType:'application/json',buffer:backup});
   await artwork.waitForFunction(()=>document.querySelector('#toast').textContent.startsWith('Artwork imported'));
   assert.equal(await artwork.evaluate(()=>JSON.stringify(SketchixArtworkEditor.snapshot())),expected,kind+' JSON round trip');
   await artwork.locator('#exportFormat').selectOption('svg');
   const svgEvent=artwork.waitForEvent('download');
   await artwork.locator('#export').click();
   const svg=await fs.readFile(await (await svgEvent).path());
   await artwork.locator('#file').setInputFiles({name:'edited.svg',mimeType:'image/svg+xml',buffer:svg});
   await artwork.waitForFunction(()=>document.querySelector('#toast').textContent.startsWith('Artwork imported'));
   assert.equal(await artwork.evaluate(()=>JSON.stringify(SketchixArtworkEditor.snapshot())),expected,kind+' SVG round trip');
   await artwork.locator('#exportFormat').selectOption('png');
   const pngEvent=artwork.waitForEvent('download');
   await artwork.locator('#export').click();
   const png=await fs.readFile(await (await pngEvent).path());
   const pixels=await artwork.evaluate(async encoded=>{
    const image=await createImageBitmap(await(await fetch('data:image/png;base64,'+encoded)).blob());
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    return {width:image.width,height:image.height,pixel:[...context.getImageData(30,30,1,1).data]};
   },png.toString('base64'));
   const document=JSON.parse(expected);
   const scale=Math.min(1,2048/document.width,2048/document.height);
   assert.deepEqual(pixels,{width:Math.ceil(document.width*scale),height:Math.ceil(document.height*scale),pixel:[255,0,0,255]},kind+' PNG raster output');
  }
  console.log('PASS sketchiX draw.io/SVG/SysML v2/PlantUML/PPTX/VSDX/JSON and both artwork editors: native edits survive import/export/reopen; PNG output dimensions and decoded pixels match.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
