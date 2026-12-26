export class Indicator {
  constructor(Notice,stop){this.Notice=Notice;this.stop=stop;}
  show(state,wave=[],seconds=0){
    if(state==="idle"){this.hide();return;}
    if(!this.notice || !this.root?.isConnected){
      this.hide();const fragment=document.createDocumentFragment();
      const root=document.createElement("div");root.className="ld-indicator";root.setAttribute("role","status");
      const dot=document.createElement("span");dot.className="ld-dot";dot.setAttribute("aria-hidden","true");
      const time=document.createElement("span");time.className="ld-time";
      const meters=document.createElement("span");meters.className="ld-wave";meters.setAttribute("aria-hidden","true");
      const bars=Array.from({length:22},()=>{const el=document.createElement("i");meters.append(el);return el;});
      const label=document.createElement("span");label.className="ld-label";
      const button=document.createElement("button");button.type="button";button.className="ld-stop";button.setAttribute("aria-label","Остановить запись");button.title="Остановить запись";
      const square=document.createElement("span");square.className="ld-square";button.append(square);
      button.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();});
      button.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();this.stop();});
      root.addEventListener("click",e=>e.stopPropagation());
      root.append(dot,time,meters,label,button);fragment.append(root);
      this.notice=new this.Notice(fragment,0);
      // Obsidian owns placement; decorate only this notice, never the toolbar.
      this.notice.containerEl?.classList.add("ld-notice");
      this.notice.messageEl?.classList.add("ld-notice-message");
      Object.assign(this,{root,dot,time,meters,bars,label,button});
    }
    const recording=state==="recording";
    this.root.classList.toggle("ld-active",recording);
    this.dot.hidden=!recording;this.time.hidden=!recording;this.meters.hidden=!recording;this.label.hidden=recording;this.button.hidden=!recording;
    this.time.textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
    this.label.textContent=state==="preparing"?"Подготовка микрофона…":"Распознавание…";
    if(recording)this.bars.forEach((bar,i)=>bar.style.height=(3+(wave[i]||0)*3.6)+"px");
  }
  hide(){this.notice?.hide();this.notice=null;this.root=null;}
}
