import {Plugin,PluginSettingTab,Setting,Notice,MarkdownView,Modal} from "obsidian";
import {LABELS,descriptors} from "./constants/languages.js";
import {ModelManager} from "./engine/model-manager.js";
import {Client,loadAssets} from "./engine/client.js";
import {Capture} from "./audio.js";
import {Session} from "./session.js";
class Recover extends Modal{
  constructor(app,text){super(app);this.text=text;}
  onOpen(){this.titleEl.setText("Распознанный текст");this.contentEl.createEl("p",{text:"Исходная заметка больше не активна или произошла ошибка. Скопируйте текст."});const t=this.contentEl.createEl("textarea");t.value=this.text;t.rows=8;t.style.width="100%";t.readOnly=true;new Setting(this.contentEl).addButton(b=>b.setButtonText("Копировать").onClick(async()=>{try{await navigator.clipboard.writeText(this.text);new Notice("Текст скопирован");}catch{t.focus();t.select();}}));}
}
class Settings extends PluginSettingTab{
  constructor(app,p){super(app,p);this.p=p;}
  display(){
    const el=this.containerEl;el.empty();el.createEl("h2",{text:"Локальная диктовка"});
    new Setting(el).setName("Язык").addDropdown(d=>{for(const [v,label] of Object.entries(LABELS))d.addOption(v,label);d.setValue(this.p.mode).onChange(async v=>{this.p.mode=v;await this.p.saveData({mode:v});this.display();});});
    const status=el.createEl("p",{text:"Проверка моделей…"});
    const mode=this.p.mode;
    Promise.all(descriptors(mode).map(d=>this.p.models.getRecord(d.id))).then(r=>{status.setText(r.every(Boolean)?"Модели готовы. Интернет для диктовки не нужен.":"Для этого режима нужно один раз скачать модели.");}).catch(()=>status.setText("Не удалось прочитать локальный кэш."));
    new Setting(el).setName("Модели").setDesc("Загрузка с репозитория TinyASR. Голос и текст никуда не отправляются.").addButton(b=>b.setButtonText("Скачать").setCta().onClick(async()=>{b.setDisabled(true);try{await loadAssets(this.p.models,mode,true,p=>status.setText(p.assetLabel+": "+p.percent+"%"));status.setText("Модели готовы. Интернет для диктовки не нужен.");}catch(e){status.setText("Ошибка загрузки: "+e.message);}finally{b.setDisabled(false);}}));
    el.createEl("p",{text:"Android: Настройки → Интерфейс → Панель редактора. Добавьте команду Local Dictation: Диктовка — начать / остановить. На компьютере можно назначить горячую клавишу."});
  }
}
export default class LocalDictation extends Plugin {
  async onload(){
    const data=await this.loadData();this.mode=Object.prototype.hasOwnProperty.call(LABELS,data?.mode)?data.mode:"auto";
    this.models=new ModelManager();
    this.session=new Session({
      assets:mode=>loadAssets(this.models,mode,false),
      engine:(events,error)=>new Client(events,error),
      capture:()=>new Capture(),
      status:(state,wave,sec)=>this.showStatus(state,wave,sec),
      message:text=>new Notice(text,5000),
      insert:(target,text)=>this.insert(target,text),
      recover:text=>new Recover(this.app,text).open(),
    });
    this.addCommand({id:"dictate",name:"Диктовка — начать / остановить",icon:"mic",editorCallback:(editor,ctx)=>{const path=ctx.file?.path;if(path)this.session.toggle({editor,path},this.mode);}});
    this.addSettingTab(new Settings(this.app,this));
  }
  showStatus(state,wave,sec){
    if(state==="idle"){this.notice?.hide();this.notice=null;return;}
    const time=String(Math.floor((sec||0)/60)).padStart(2,"0")+":"+String((sec||0)%60).padStart(2,"0");
    const text=state==="preparing"?"Диктовка: подготовка…":state==="finalizing"?"Распознавание…": "🔴 "+time+"  "+wave;
    if(!this.notice)this.notice=new Notice(text,0);else this.notice.setMessage(text);
  }
  insert(target,text){
    const active=this.app.workspace.getActiveViewOfType(MarkdownView);
    if(active?.file?.path!==target.path||active.editor!==target.editor){new Recover(this.app,text).open();return;}
    const editor=target.editor;const pos=editor.getCursor("to");const line=editor.getLine(pos.line);const before=line.slice(0,pos.ch);const after=line.slice(pos.ch);
    const prefix=before&&!/\s$/.test(before)&&!/^\s*[#>*+-]$/.test(before)&&!(/^[.,!?;:]/.test(text))?" ":"";
    const suffix=after&&!/^\s|^[.,!?;:)]/.test(after)?" ":"";
    editor.replaceRange(prefix+text+suffix,pos);
    editor.setCursor({line:pos.line,ch:pos.ch+prefix.length+text.length+suffix.length});
  }
  onunload(){void this.session?.dispose();this.notice?.hide();this.notice=null;}
}
