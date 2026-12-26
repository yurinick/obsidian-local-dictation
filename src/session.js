import {normalizeRecording} from "./signal.js";
export const join=(a,b)=>[a,b].filter(Boolean).join(" ").replace(/\s+([,.!?;:])/g,"$1").trim();
export class Transcript {
  constructor(){this.text="";this.partial="";}
  add(events){for(const e of events){if(e.type==="commit"){this.text=join(this.text,e.text);this.partial="";}else if(e.type==="replace"){this.text=e.text.trim();this.partial="";}else if(e.type==="partial"){this.partial=e.text;}}}
}
export class Meter {
  constructor(){this.history=Array(22).fill(0);this.peak=0;}
  add(rms){this.peak=Math.max(this.peak,Math.max(0,Number(rms)||0));}
  tick(){this.history.shift();this.history.push(Math.max(0,Math.min(7,Math.round((20*Math.log10(Math.max(1e-8,this.peak))+65)/50*7))));this.peak=0;return [...this.history];}
}
export class Session {
  constructor(deps){this.d=deps;this.state="idle";this.serial=0;}
  toggle(target,mode){if(this.state==="recording")return this.stop();if(this.state==="preparing")return this.cancel();if(this.state==="idle")return this.start(target,mode);}
  async start(target,mode){
    this.state="preparing";const id=++this.serial;
    this.target=target;this.parts=[];this.samples=0;this.transcript=new Transcript();this.meter=new Meter();this.d.status("preparing");
    try {
      const assets=await this.d.assets(mode);
      if(id!==this.serial)return;
      const engine=this.d.engine(e=>{if(id===this.serial)this.transcript.add(e);},e=>{if(id===this.serial)this.fail(e);});this.engine=engine;
      await engine.start(assets,mode);
      if(id!==this.serial)return;
      const capture=this.d.capture();this.capture=capture;
      await capture.start(pcm=>{if(id===this.serial){this.parts.push(pcm);this.samples+=pcm.length;if(this.samples>=16000*600&&this.state==="recording")void this.stop();}},rms=>{if(id===this.serial)this.meter.add(rms);},e=>{if(id===this.serial)this.fail(e);});
      if(id!==this.serial){await capture.close();return;}
      this.state="recording";this.started=Date.now();this.d.status("recording",this.meter.tick(),0);
      this.timer=setInterval(()=>this.d.status("recording",this.meter.tick(),Math.floor((Date.now()-this.started)/1000)),90);
    } catch(e){if(id===this.serial)await this.fail(e);}
  }
  async stop(){
    if(this.state!=="recording")return;
    const id=this.serial;this.state="finalizing";clearInterval(this.timer);this.d.status("finalizing");
    try{
      await this.capture.stop();
      if(id!==this.serial)return;
      const signal=normalizeRecording(this.parts);this.parts=[];
      if(signal.seconds<0.25 || signal.peak<0.00015){this.d.message("Микрофон не передал достаточный аудиосигнал ("+signal.seconds.toFixed(1)+" с).");await this.reset();return;}
      for(let i=0;i<signal.pcm.length;i+=8000)this.engine.push(signal.pcm.slice(i,i+8000));
      await this.engine.stop();
      if(id!==this.serial)return;
      const text=this.transcript.text.trim();
      if(text)this.d.insert(this.target,text);else this.d.message("Речь не распознана. Запись: "+signal.seconds.toFixed(1)+" с, уровень "+Math.round(20*Math.log10(Math.max(signal.high,1e-8)))+" дБFS, усиление ×"+signal.gain.toFixed(1)+".");
      await this.reset();
    }catch(e){if(id===this.serial)await this.fail(e);}
  }
  async reset(){
    ++this.serial;clearInterval(this.timer);this.state="closing";
    const engine=this.engine,capture=this.capture;this.engine=null;this.capture=null;this.parts=[];
    try{engine?.close();}catch{}try{await capture?.close();}catch{}
    this.state="idle";this.d.status("idle");
  }
  async cancel(){await this.reset();this.d.message("Диктовка отменена.");}
  async fail(e){
    const text=this.transcript?.text?.trim();
    await this.reset();
    if(text)this.d.recover(text);
    this.d.message("Диктовка: "+(e?.message||String(e)));
  }
  async dispose(){await this.reset();}
}
