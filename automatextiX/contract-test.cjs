'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('./engine.js');
const root=__dirname,artifact=JSON.parse(fs.readFileSync(path.join(root,'workflow.schema.json'),'utf8'));
assert.deepEqual(artifact,A.schema,'downloadable schema artifact must match the runtime schema');
const edgeSchema=artifact.properties.edges.items;assert.ok(!edgeSchema.required.includes('mapping'),'legacy edges may omit a mapping');assert.equal(edgeSchema.properties.mapping.maxProperties,64);assert.equal(edgeSchema.properties.mapping.propertyNames.pattern,'^[A-Za-z_][A-Za-z0-9_]{0,63}$');
const typeRule=type=>artifact.properties.nodes.items.allOf.find(rule=>rule.if.properties.type.const===type).then.properties.config;
for(const type of Object.keys(A.TYPES)){
 const trigger={id:'start',type:'trigger',name:'Start',x:0,y:0,config:A.clone(A.TYPES.trigger.config)};
 if(type==='trigger'){assert.doesNotThrow(()=>A.validate({version:1,name:type,nodes:[trigger],edges:[]}));continue;}
 const node={id:'node',type,name:type,x:200,y:0,config:A.clone(A.TYPES[type].config)};
 assert.doesNotThrow(()=>A.validate({version:1,name:type,nodes:[trigger,node],edges:[{id:'edge',source:'start',target:'node',port:'out'}]}),type+' defaults must remain valid');
}
for(const [type,key,rule]of [
 ['http','method',{enum:['GET','POST','PUT','PATCH','DELETE']}],['web','method',{enum:['GET','POST','PUT','PATCH','DELETE']}],
 ['http','concurrency',{type:'integer',minimum:1,maximum:8}],['web','concurrency',{type:'integer',minimum:1,maximum:8}],
 ['condition','operator',{enum:['eq','neq','gt','gte','lt','lte','contains','exists']}],
 ['ai','rounds',{type:'integer',minimum:1,maximum:10}],['ai','timeout',{minimum:100,maximum:30000}],
 ['agent','maxSteps',{type:'integer',minimum:1,maximum:100}],['agent','maxToolCalls',{type:'integer',minimum:1,maximum:100}],['agent','timeout',{minimum:1000,maximum:120000}],
 ['command','timeout',{minimum:100,maximum:30000}],['readFile','encoding',{enum:['text','json','base64']}],['writeFile','encoding',{enum:['text','json','base64']}]
]){const actual=typeRule(type).properties[key];for(const [constraint,value]of Object.entries(rule))assert.deepEqual(actual[constraint],value,`${type}.${key} schema must describe ${constraint}`);}
assert.equal(artifact.properties.nodes.items.properties.name.pattern,'.*\\S.*');assert.equal(typeRule('writeFile').properties.mimeType.pattern,'^[^\\r\\n\\u0000]*$');
for(const type of ['http','web']){assert.equal(A.TYPES[type].config.concurrency,1,`${type} concurrency must default to sequential`);assert.ok(!typeRule(type).required.includes('concurrency'),`${type} legacy configuration may omit concurrency`);const flow={version:1,name:'invalid request concurrency',nodes:[{id:'start',type:'trigger',name:'Start',x:0,y:0,config:A.clone(A.TYPES.trigger.config)},{id:'request',type,name:'Request',x:200,y:0,config:{...A.clone(A.TYPES[type].config),concurrency:9}}],edges:[{id:'edge',source:'start',target:'request',port:'out'}]};assert.throws(()=>A.validate(flow),/concurrency/);}
for(const type of ['ai','agent','web','command','readFile','writeFile','listFiles']){const resultKey=typeRule(type).properties.resultKey;assert.equal(resultKey.pattern,'^[A-Za-z_][A-Za-z0-9_]{0,63}$');assert.deepEqual(resultKey.not,{enum:['__proto__','prototype','constructor']});}
for(const file of ['example-workflow.json','examples/iterative-ai-chat.json','examples/workspace-file-roundtrip.json']){
 const flow=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
 assert.doesNotThrow(()=>A.validate(flow),file+' must remain importable');
}
const workspaceInput=JSON.parse(fs.readFileSync(path.join(root,'examples/workspace-input.json'),'utf8'));
assert.doesNotThrow(()=>A.validate({version:1,name:'workspace input fixture',nodes:[{id:'start',type:'trigger',name:'Start',x:0,y:0,config:{data:JSON.stringify(workspaceInput)}}],edges:[]}));
const trigger={id:'start',type:'trigger',name:'Start',x:0,y:0,config:A.clone(A.TYPES.trigger.config)},legacyAI={id:'ai',type:'ai',name:'AI',x:200,y:0,config:{system:A.TYPES.ai.config.system,prompt:'Legacy prompt',timeout:30000,resultKey:'ai',keepInput:true}};
assert.doesNotThrow(()=>A.validate({version:1,name:'Legacy AI flow',nodes:[trigger,legacyAI],edges:[{id:'edge',source:'start',target:'ai',port:'out'}]}),'legacy AI config must keep its runtime defaults');
console.log('PASS: runtime/download schema synchronization, task node bounds, valid task defaults, legacy AI compatibility and all workflow examples.');
