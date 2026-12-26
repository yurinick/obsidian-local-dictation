import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {WORKER_SCRIPT} from '../src/engine/tinyasr-worker.js';
import assert from 'node:assert/strict';
const dir=process.argv[2]||'../engine-test';
const buf=n=>{const f=readFileSync(`${dir}/${n}`); const b=n.endsWith('.gz')?gunzipSync(f):f;return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const en=new Float32Array(buf('en.pcm')),ru=new Float32Array(buf('ru-real.pcm')),lt=new Float32Array(buf('lt-real.pcm'));
let msg=[],ctx;
function call(data){msg=[];ctx.onmessage({data});const err=msg.find(m=>m.type==='error');if(err)throw Error(err.message);return msg;}
function load(primary,auto=false,extra=false){ctx={};new Function('self','postMessage',WORKER_SCRIPT)(ctx,m=>msg.push(m));assert.equal(call({type:'load',wasm:buf('tinyasr.wasm'),model:buf(primary+'.tzf.gz'),vad:buf('silero_vad.onnx.gz'),lid:auto?buf('tinylid.bin.gz'):null,extra:extra?buf('lt-lv.tzf.gz'):null})[0].type,'loaded');}
function run(mode, input, languages=[]){
  const events=[];const add=m=>{for(const r of m) events.push(...(r.events||[]));};
  assert.equal(call({type:'start',lang:mode})[0].type,'started');
  for(let i=0;i<input.length;i+=8000)add(call({type:'push',pcm:input.slice(i,i+8000),ack:true}));
  add(call({type:'stop'}));
  const actual=events.filter(e=>e.type==='language');const transcript=events.filter(e=>e.type==='commit'||e.type==='replace');
  for(const lang of languages)assert(actual.some(e=>e.language===lang && e.confidence>=0.4),`Missing confident language ${lang}`);
  assert(transcript.some(e=>e.text.trim()),`Empty transcript ${mode}`);
  const commits=events.filter(e=>e.type==='commit');let last=-1;for(const e of commits){assert(e.startSec===null||e.startSec>=last);last=e.startSec??last;}
  console.log('PASS',mode,'expected',languages.join(',')||'manual','languages',actual.map(e=>`${e.language}:${Math.round(e.confidence*100)}%`).join(','),'characters',transcript.map(e=>e.text).join(' ').length);
}
load('en-ru-uk',true,true);
run('en',en);run('ru',ru);run('auto',en,['en']);run('ru-en',en,['en']);run('ru-en',ru,['ru']);run('auto',lt,['lt']);
const mixed=new Float32Array(ru.length+en.length+lt.length+32000);mixed.set(ru);mixed.set(en,ru.length+16000);mixed.set(lt,ru.length+en.length+32000);run('auto',mixed,['ru','en','lt']);
assert.equal(call({type:'start',lang:'auto'})[0].type,'started');assert.equal(call({type:'push',pcm:new Float32Array(32000),ack:true})[0].events.length,0);assert.deepEqual(call({type:'stop'})[0].events,[]);console.log('PASS silence');
load('lt-lv');run('lt',lt);console.log('PASS real WASM recognition and routing');
