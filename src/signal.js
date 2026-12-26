// Normalize low-level microphone recordings locally before ASR.
// Measure 20 ms frames, ignore stationary low-level noise and silence, cap gain.
export function normalizeRecording(parts){
  const count=parts.reduce((n,p)=>n+p.length,0);
  const pcm=new Float32Array(count);
  let offset=0;for(const p of parts){pcm.set(p,offset);offset+=p.length;}
  const levels=[];let peak=0;
  for(let i=0;i<pcm.length;i+=320){
    let sum=0;const end=Math.min(i+320,pcm.length);
    for(let j=i;j<end;j++){const v=Number.isFinite(pcm[j])?pcm[j]:0;pcm[j]=v;sum+=v*v;peak=Math.max(peak,Math.abs(v));}
    levels.push(Math.sqrt(sum/(end-i)));
  }
  levels.sort((a,b)=>a-b);
  const quantile=q=>levels[Math.floor((levels.length-1)*q)]||0;
  const high=quantile(.95),floor=quantile(.20);
  // A nearly uniform quiet input is likely noise, not speech. Never amplify it.
  const gain=high>=.00015 && (high>floor*1.6 || high>=.012)?Math.max(1,Math.min(64,.065/high)):1;
  if(gain>1)for(let i=0;i<pcm.length;i++)pcm[i]=Math.max(-1,Math.min(1,pcm[i]*gain));
  return {pcm,seconds:count/16000,peak,high,gain};
}
