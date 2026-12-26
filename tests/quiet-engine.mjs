import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {WORKER_SCRIPT} from "../src/engine/tinyasr-worker.js";
import {Session} from "../src/session.js";
import assert from "node:assert/strict";
const dir=process.argv[2]||"../engine-test";
const buf=n=>{const f=readFileSync(dir+"/"+n);const b=n.endsWith(".gz")?gunzipSync(f):f;return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const assets={wasm:buf("tinyasr.wasm"),model:buf("en-ru-uk.tzf.gz"),vad:buf("silero_vad.onnx.gz"),lid:buf("tinylid.bin.gz"),extra:buf("lt-lv.tzf.gz")};
let emit;const ctx={};new Function("self","postMessage",WORKER_SCRIPT)(ctx,m=>emit(m));
const call=data=>ctx.onmessage({data});
emit=m=>{if(m.type==="error")throw Error(m.message);};call({type:"load",...assets});
for(const [lang,file,mode] of [["ru","ru-real.pcm","ru-en"],["en","en.pcm","ru-en"],["lt","lt-real.pcm","auto"]]){
 const input=Float32Array.from(new Float32Array(buf(file)),x=>x*.015);
 let inserted="",errors=[],langs=[],pushed=0,pcm,level;
 const session=new Session({
   assets:async()=>({}),status:()=>{},message:m=>errors.push(m),recover:()=>{},insert:(_,text)=>inserted=text,
   engine:(onEvents)=>({start:async(_,lang)=>{emit=m=>{if(m.type==="error")throw Error(m.message);if(m.events){langs.push(...m.events.filter(e=>e.type==="language"));onEvents(m.events);}};call({type:"start",lang});},push:p=>{pushed+=p.length;call({type:"push",pcm:p,ack:true});},stop:async()=>call({type:"stop"}),close:()=>{}}),
   capture:()=>({start:async(p,l)=>{pcm=p;level=l;},stop:async()=>{},close:async()=>{}}),
 });
 await session.start({path:"test"},mode);
 for(let i=0;i<input.length;i+=701){const chunk=input.slice(i,i+701);pcm(chunk);level(Math.sqrt(chunk.reduce((s,v)=>s+v*v,0)/chunk.length));}
 assert.equal(pushed,0,"audio buffered before normalization");
 await session.stop();assert.equal(session.state,"idle");assert.equal(pushed,input.length);assert.equal(errors.length,0,errors.join(";"));
 assert(langs.some(e=>e.language===lang),"expected "+lang);assert(inserted.length>10,"missing transcription");
 console.log("PASS quiet microphone",lang,"(1.5% original amplitude):",inserted);
}
