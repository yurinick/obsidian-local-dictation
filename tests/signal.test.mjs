import test from "node:test";
import assert from "node:assert/strict";
import {normalizeRecording} from "../src/signal.js";
test("very quiet changing microphone signal is amplified",()=>{
 const a=Float32Array.from({length:16000},(_,i)=>Math.sin(i*.18)*(.0002+.0015*(1+Math.sin(i/1200))));
 const r=normalizeRecording([a]);assert(r.gain>10);assert(r.pcm.some(v=>Math.abs(v)>.04));assert.equal(r.seconds,1);
});
test("silent and stationary low-level input are not amplified",()=>{
 for(const a of [new Float32Array(16000),Float32Array.from({length:16000},(_,i)=>.0005*Math.sin(i))]){const r=normalizeRecording([a]);assert.equal(r.gain,1);assert.deepEqual(r.pcm,a);}
});
test("nonfinite samples are repaired and amplified samples stay bounded",()=>{
 const a=Float32Array.from({length:16000},(_,i)=>i===0?Infinity:i===1?1:Math.sin(i*.18)*(.001+.002*Math.sin(i/1200)));
 const r=normalizeRecording([a]);assert(r.pcm.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
});
