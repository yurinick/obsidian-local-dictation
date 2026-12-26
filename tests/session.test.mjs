import test from "node:test";
import assert from "node:assert/strict";
import {Session,Meter,Transcript} from "../src/session.js";
import {Resampler} from "../src/audio.js";
function setup(overrides={}){
 const log=[],pushed=[];let pcm,level,err,events;
 const capture={start:async(p,l,e)=>{pcm=p;level=l;err=e;},stop:async()=>{pcm(new Float32Array(4000).fill(.1));},close:async()=>log.push("mic closed")};
 const engine={start:async()=>{},push:p=>pushed.push(...p),stop:async()=>{events([{type:"commit",text:"Привет"},{type:"replace",text:"Привет, мир!"}]);},close:()=>log.push("engine closed")};
 const d={assets:async()=>({}),engine:(e)=>{events=e;return engine;},capture:()=>capture,status:(s,w)=>log.push([s,w]),message:m=>log.push(m),insert:(t,x)=>log.push([t,x]),recover:t=>log.push(["recover",t]),...overrides};
 return {s:new Session(d),log,pushed,feed:(v)=>{pcm(new Float32Array(8000).fill(v));level(v);},failure:e=>err(e)};
}
test("full toggle cycle captures raw samples, stop flushes then inserts once",async()=>{
 const x=setup();await x.s.toggle("note","auto");assert.equal(x.s.state,"recording");x.feed(.3);
 await new Promise(r=>setTimeout(r,110));
 assert(x.log.some(a=>Array.isArray(a)&&a[0]==="recording"&&a[1].some(v=>v>0)));
 await x.s.toggle("note","auto");assert.equal(x.s.state,"idle");assert.equal(x.pushed.length,12000);
 assert.deepEqual(x.log.filter(a=>Array.isArray(a)&&a[0]==="note"),[["note","Привет, мир!"]]);assert(x.log.includes("mic closed"));
});
test("cancel during preparation never opens microphone",async()=>{
 let resolve;const x=setup({assets:()=>new Promise(r=>resolve=r),capture:()=>{throw Error("must not capture");}});
 const p=x.s.start("note","ru");await x.s.toggle("note","ru");resolve({});await p;assert.equal(x.s.state,"idle");
});
test("missing models error returns to idle",async()=>{const x=setup({assets:async()=>{throw Error("Нет модели");}});await x.s.start("note","auto");assert.equal(x.s.state,"idle");assert(x.log.includes("Диктовка: Нет модели"));});
test("waveform is based on actual levels",()=>{const m=new Meter();assert.deepEqual(m.tick(),Array(22).fill(0));m.add(.004);assert(m.tick().at(-1)>0);});
test("resampling 48 kHz to 16 kHz remains continuous through chunks",()=>{const r=new Resampler(48000);const out=[...r.push(Float32Array.of(1,1)),...r.push(Float32Array.of(1,1,1,1)),...r.flush()];assert.deepEqual(out,[1,1]);});
test("final text respects replace and does not include unstable partial",()=>{const t=new Transcript();t.add([{type:"commit",text:"one"},{type:"partial",text:"two"},{type:"replace",text:"one two"}]);assert.equal(t.text,"one two");});
