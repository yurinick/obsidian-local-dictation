import {WORKER_SCRIPT} from "./tinyasr-worker.js";
import {descriptors} from "../constants/languages.js";
export async function loadAssets(manager,mode,download,progress) {
  const values=[];
  for(const d of descriptors(mode)) {
    const record=await manager.getRecord(d.id);
    if (!record && !download) throw Error("Сначала скачайте модели в настройках Local Dictation.");
    values.push(record?.data ?? await manager.ensureAsset(d,progress));
  }
  const [wasm,vad,model,lid,extra]=values;
  return {wasm,vad,model,lid,extra};
}
export class Client {
  constructor(onEvents,onError) {
    this.onEvents=onEvents;this.onError=onError;
    const url=URL.createObjectURL(new Blob([WORKER_SCRIPT],{type:"text/javascript"}));
    try {this.worker=new Worker(url);} finally {URL.revokeObjectURL(url);}
    this.worker.onmessage=({data})=>{
      if(data.type==="error"){this.fail(Error(data.message));return;}
      if(data.events) this.onEvents(data.events);
      if(this.pending?.type===data.type){const p=this.pending;this.pending=null;clearTimeout(p.timer);p.resolve();}
    };
    this.worker.onerror=e=>this.fail(Error(e.message||"Сбой движка TinyASR"));
    this.worker.onmessageerror=()=>this.fail(Error("Ошибка обмена с движком TinyASR"));
  }
  request(message,type,timeout=120000) {
    if(this.closed||this.pending) return Promise.reject(Error("Движок недоступен"));
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>this.fail(Error("Движок не ответил вовремя")),timeout);
      this.pending={type,resolve,reject,timer};
      try {this.worker.postMessage(message);} catch(e){this.fail(e);}
    });
  }
  async start(assets,lang){await this.request({type:"load",...assets},"loaded");await this.request({type:"start",lang},"started");}
  push(pcm){if(!this.closed)this.worker.postMessage({type:"push",pcm,ack:false},[pcm.buffer]);}
  stop(){return this.request({type:"stop"},"stopped");}
  fail(e){if(this.closed)return; const p=this.pending;this.pending=null;if(p){clearTimeout(p.timer);p.reject(e);}else this.onError(e);}
  close(){this.closed=true;if(this.pending){clearTimeout(this.pending.timer);this.pending.reject(Error("Сеанс отменён"));this.pending=null;}this.worker.terminate();}
}
