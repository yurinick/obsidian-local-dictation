import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
test("packaged plugin registers mic command, uses native Notice and safely inserts into active editor",async()=>{
 const notices=[];
 class Element{constructor(){this.children=[];this.style={};this.isConnected=false;this.handlers={};this.classList={add(){},toggle(){}};}append(...nodes){this.children.push(...nodes);if(this.isConnected)nodes.forEach(n=>n.connect());}connect(){this.isConnected=true;this.children.forEach(n=>n.connect());}setAttribute(){}addEventListener(n,f){this.handlers[n]=f;}}
 const document={createDocumentFragment:()=>new Element(),createElement:()=>new Element()};
 class Notice{constructor(fragment,timeout){this.fragment=fragment;fragment.connect();this.timeout=timeout;notices.push(this);}hide(){this.hidden=true;}}
 class Plugin{async loadData(){return {mode:"ru-en"}}addCommand(c){this.cmd=c;}addSettingTab(){}}
 class PluginSettingTab{constructor(){}}
 class Modal{}
 class MarkdownView{}
 const module={exports:{}};
 const ctx={document,module,exports:module.exports,require:n=>{assert.equal(n,"obsidian");return {Notice,Plugin,PluginSettingTab,Setting:class{},Modal,MarkdownView};}};
 vm.runInNewContext(readFileSync(new URL("../main.js",import.meta.url),"utf8"),ctx);
 const p=new module.exports.default();await p.onload();
 assert.equal(p.cmd.icon,"mic");assert.equal(p.cmd.id,"dictate");
 const editor={getCursor:()=>({line:0,ch:3}),getLine:()=>"1. ",replaceRange:(t,pos)=>{assert.equal(t,"Привет!");assert.equal(pos.ch,3);editor.inserted=t;},setCursor:()=>{}};
 p.app={workspace:{getActiveViewOfType:()=>({file:{path:"note.md"},editor})}};
 let received;p.session.toggle=(target,mode)=>{received={target,mode};};p.cmd.editorCallback(editor,{file:{path:"note.md"}});assert.equal(received.target.path,"note.md");assert.equal(received.mode,"ru-en");
 p.showStatus("preparing");p.showStatus("recording",[0,5,2],5);assert.equal(notices.length,1);assert.equal(notices[0].timeout,0);assert.equal(p.indicator.time.textContent,"00:05");assert.equal(p.indicator.bars[1].style.height,"21px");
 let stopped=0;p.session.stop=()=>{stopped++;};p.indicator.button.handlers.click({preventDefault(){},stopPropagation(){}});assert.equal(stopped,1);
 p.showStatus("finalizing");assert.equal(p.indicator.label.textContent,"Распознавание…");p.showStatus("idle");assert(notices[0].hidden);
 p.insert(received.target,"Привет!");assert.equal(editor.inserted,"Привет!");
});
