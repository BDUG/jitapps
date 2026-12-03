'use strict';
const assert=require('node:assert/strict'),{performance}=require('node:perf_hooks'),A=require('./engine.js');
const nodes=[{id:'trigger',type:'trigger',name:'Start',x:0,y:0,config:A.clone(A.TYPES.trigger.config)}];
for(let i=1;i<50;i++)nodes.push({id:'step-'+i,type:'set',name:'Step '+i,x:i*20,y:0,config:{fields:'{"position":'+i+'}',keepInput:true}});
const edges=[],pairs=new Set();function add(source,target){const key=source+':'+target;if(pairs.has(key)||edges.length>=100)return;pairs.add(key);edges.push({id:'edge-'+edges.length,source,target,port:'out'});}
for(let i=1;i<50;i++)add('trigger','step-'+i);
for(let i=1;i<49&&edges.length<100;i++)for(let j=i+1;j<50&&edges.length<100;j++)add('step-'+i,'step-'+j);
const flow={version:1,name:'Maximum graph validation',nodes,edges};assert.equal(nodes.length,50);assert.equal(edges.length,100);const started=performance.now();for(let i=0;i<1000;i++)assert.equal(A.validate(flow).nodes.length,50);const elapsed=performance.now()-started;console.log('PASS: validated a 50-node/100-edge DAG 1,000 times in '+elapsed.toFixed(1)+' ms ('+(elapsed/1000).toFixed(3)+' ms per validation).');
