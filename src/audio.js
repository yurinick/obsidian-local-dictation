// Capture raw audio, no external services. AudioWorklet is preferred;
// ScriptProcessor is a compatibility fallback for older WebViews.
const worklet=`
class DictationInput extends AudioWorkletProcessor {
  constructor(){super();this.buf=new Float32Array(2048);this.n=0;this.done=false;
    this.port.onmessage=e=>{if(e.data==="flush"){this.done=true;this.send();this.port.postMessage("flushed");}};}
  send(){if(!this.n)return;const a=this.buf.slice(0,this.n);this.n=0;this.port.postMessage(a,[a.buffer]);}
  process(inputs){if(this.done)return false;const a=inputs[0]?.[0];if(a)for(const v of a){this.buf[this.n++]=v;if(this.n===this.buf.length)this.send();}return true;}
}
registerProcessor("local-dictation-input",DictationInput);`;
export class Resampler {
  constructor(rate){this.rate=rate;this.phase=0;this.sum=0;this.n=0;}
  push(input){
    const out=[];
    for(const v of input){this.sum+=v;this.n++;this.phase+=16000;
      if(this.phase>=this.rate){out.push(this.sum/this.n);this.sum=0;this.n=0;this.phase-=this.rate;}}
    return Float32Array.from(out);
  }
  flush(){const out=this.n?Float32Array.of(this.sum/this.n):new Float32Array();this.n=0;this.sum=0;this.phase=0;return out;}
}
export class Capture {
  async start(onPcm,onLevel,onError) {
    if(!navigator.mediaDevices?.getUserMedia)throw Error("Микрофон недоступен.");
    this.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:true,autoGainControl:true},video:false});
    if(this.closed){this.stream.getTracks().forEach(t=>t.stop());throw Error("Сеанс отменён");}
    try {
      const Context=window.AudioContext||window.webkitAudioContext;
      this.ctx=new Context();await this.ctx.resume();
      if(this.closed)throw Error("Сеанс отменён");
      this.resampler=new Resampler(this.ctx.sampleRate);
      this.onPcm=onPcm;
      const receive=a=>{if(this.closed)return;let sum=0;for(const x of a)sum+=x*x;onLevel(Math.sqrt(sum/Math.max(a.length,1)));const pcm=this.resampler.push(a);if(pcm.length)onPcm(pcm);};
      this.source=this.ctx.createMediaStreamSource(this.stream);
      this.gain=this.ctx.createGain();this.gain.gain.value=0;this.gain.connect(this.ctx.destination);
      if(this.ctx.audioWorklet&&typeof AudioWorkletNode!=="undefined"){
        const url=URL.createObjectURL(new Blob([worklet],{type:"text/javascript"}));
        try {await this.ctx.audioWorklet.addModule(url);if(this.closed)throw Error("Сеанс отменён");this.node=new AudioWorkletNode(this.ctx,"local-dictation-input");this.isWorklet=true;this.node.port.onmessage=e=>{if(e.data==="flushed")this.flushAck?.();else if(e.data instanceof Float32Array)receive(e.data);};}
        catch(e){if(this.closed)throw e;this.node=null;} finally{URL.revokeObjectURL(url);}
      }
      if(!this.node){this.node=this.ctx.createScriptProcessor(2048,1,1);this.node.onaudioprocess=e=>receive(e.inputBuffer.getChannelData(0));}
      this.node.connect(this.gain);this.source.connect(this.node);
      for(const track of this.stream.getAudioTracks())track.onended=()=>{if(!this.closed&&!this.stopping)onError(Error("Микрофон отключён"));};
    } catch(e){await this.close();throw e;}
  }
  async stop(){
    this.stopping=true;
    if(this.isWorklet&&!this.closed){
      await new Promise(resolve=>{const timer=setTimeout(resolve,300);this.flushAck=()=>{clearTimeout(timer);resolve();};this.node.port.postMessage("flush");});
    }
    const tail=this.resampler?.flush();if(tail?.length)this.onPcm(tail);
    await this.close();
  }
  async close(){
    this.closed=true;
    for(const track of this.stream?.getTracks()||[]){track.onended=null;track.stop();}
    for(const node of [this.source,this.node,this.gain])try{node?.disconnect();}catch{}
    if(this.node?.port)this.node.port.onmessage=null;
    try{await this.ctx?.close();}catch{}
  }
}
