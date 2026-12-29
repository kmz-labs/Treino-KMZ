import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { test } from 'node:test';
// Regressão de fluxo com DOM mínimo: objetivo A-D, água/peso, sessão,
// timer registrando descanso real, finalizar, perfil e temas.
test('fluxo completo do app sem erro', async () => {
const root = new URL('../www/', import.meta.url).pathname;
class El {
  constructor(tag='div'){ this.tagName=tag; this.dataset={}; this.attrs={}; this.listeners={};
    this.style={ setProperty:(k,v)=>{this.style[k]=v;} }; this.value=''; this.textContent='';
    this._html=''; this.checked=false;
    this.classList={ _s:new Set(), toggle:(c,f)=>{f?this.classList._s.add(c):this.classList._s.delete(c);},
      add:c=>this.classList._s.add(c), remove:c=>this.classList._s.delete(c),
      contains:c=>this.classList._s.has(c) }; }
  querySelector(){ return getEl('modal-box'); }
  removeEventListener(t,f){ this.listeners[t]=(this.listeners[t]||[]).filter(x=>x!==f); }
  focus(){ this.focused=true; }
  set innerHTML(v){ this._html=v; } get innerHTML(){ return this._html; }
  setAttribute(k,v){ this.attrs[k]=v; } getAttribute(k){ return this.attrs[k]; }
  addEventListener(t,f){ if(t==='click') this.listeners[t]=[f]; else (this.listeners[t]??=[]).push(f); } // re-render no DOM real cria elemento novo
  dispatch(t){ (this.listeners[t]||[]).forEach(f=>f({target:this})); }
  click(){ this.dispatch('click'); }
  scrollIntoView(){}
}
const byId={}; const getEl=id=>byId[id]??=new El();
const tabs=['hoje','treinos','historico','perfil','creditos'].map(v=>{const e=new El('button');e.dataset.view=v;return e;});
const views=tabs.map(t=>{const e=new El('section');e.id='view-'+t.dataset.view;return e;});
const modes=['claro','escuro','sistema'].map(m=>{const e=new El('button');e.dataset.mode=m;return e;});
function parse(html, attr){
  const out=[]; const re=new RegExp(attr+'="([^"]*)"','g'); let m;
  while((m=re.exec(html||''))){ const e=new El('input');
    const key=attr.replace('data-','').replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
    e.dataset[key]=m[1];
    const tagStart=html.lastIndexOf('<',m.index), tagEnd=html.indexOf('>',m.index);
    const tag=html.slice(tagStart,tagEnd+1);
    const val=/value="([^"]*)"/.exec(tag); if(val) e.value=val[1];
    if(/\bchecked\b/.test(tag)) e.checked=true;
    if(tag.startsWith('<textarea')) e.value=html.slice(tagEnd+1,html.indexOf('</textarea>',tagEnd));
    out.push(e); }
  return out;
}
let swatches=[]; const cache=new Map();
function cached(key,html,attr){ const k=key+'|'+html; if(!cache.has(k)) cache.set(k,parse(html,attr)); return cache.get(k); }
const document={
  documentElement:new El('html'), getElementById:getEl,
  querySelector:()=>getEl('meta-theme'),
  querySelectorAll(sel){
    if(sel==='.tabs button') return tabs;
    if(sel==='.view') return views;
    if(sel==='[data-mode]') return modes;
    if(sel==='#swatches .swatch'){ if(!swatches.length) swatches=parse(getEl('swatches').innerHTML,'data-cor'); return swatches; }
    if(sel==='[data-start]') return cached(sel,getEl('start-list').innerHTML,'data-start');
    if(sel==='[data-goal]') return cached(sel,getEl('goal-list').innerHTML,'data-goal');
    if(sel==='#workout-list input[data-f]'){
      const html=getEl('workout-list').innerHTML, out=[];
      for(const m of html.matchAll(/data-w="(\d+)" data-e="(\d+)" data-f="(\w+)" value="([^"]*)"/g)){
        const e=new El('input'); e.dataset={w:m[1],e:m[2],f:m[3]}; e.value=m[4]; out.push(e);} return out; }
    for(const a of ['data-add-ex','data-del-ex','data-del-w'])
      if(sel===`[${a}]`) return cached(sel,getEl('workout-list').innerHTML,a);
    const m=/^\[(data-[\w-]+)\]$/.exec(sel);
    if(m) return cached(sel,getEl('session-area').innerHTML,m[1]);
    return [];
  }
};
const store={};
document.body=new El('body'); document.addEventListener=()=>{}; document.removeEventListener=()=>{};
const ctx={ console, setInterval, clearInterval, Date, JSON, Math, Number, String, Array, Object, Set, Promise,
  document, localStorage:{ getItem:k=>store[k]??null, setItem:(k,v)=>{store[k]=v;}, removeItem:k=>{delete store[k];} },
  navigator:{ vibrate:()=>{} },
  matchMedia:()=>({ matches:true, addEventListener:()=>{} }) };
const barCalls={status:[],system:[]};
ctx.statusbar={setBackgroundColor:c=>barCalls.status.push(c)};
ctx.KMZSystemBars={setColors:(s,n)=>barCalls.system.push([s,n])};
ctx.window=ctx; ctx.self=ctx;
vm.createContext(ctx);
vm.runInContext(readFileSync(root+'js/data.js','utf8'),ctx);
vm.runInContext(readFileSync(root+'js/app.js','utf8'),ctx);
const state=()=>JSON.parse(store['treino-kmz-v1']);
assert.equal(document.documentElement.dataset.theme,'escuro','sistema escuro aplicado');
assert.ok(barCalls.status.length && barCalls.system.length,'barras do sistema recebem a cor do tema');
assert.equal(barCalls.status.at(-1),barCalls.system.at(-1)[0],'barra superior na cor do topo');
// objetivo hipertrofia -> A-D
document.querySelectorAll('[data-goal]').find(b=>b.dataset.goal==='hipertrofia').click();
assert.equal(state().workouts.length,4);
await new Promise(r=>setTimeout(r,10));
assert.equal(getEl('modal-title').textContent,'Treinos carregados','modal próprio, sem alert nativo');
getEl('modal-confirm').click(); await new Promise(r=>setTimeout(r,10));
// água + peso
getEl('agua-input').value='500'; getEl('agua-add').click();
getEl('peso-input').value='66,5'; getEl('peso-save').click();
assert.equal(Object.values(state().water)[0],500);
assert.equal(Object.values(state().weights)[0],66.5);
// iniciar treino A, marcar série, digitar sem blur, timer, finalizar
document.querySelectorAll('[data-start]')[0].click();
assert.match(getEl('session-area').innerHTML,/em andamento/);
const sets=document.querySelectorAll('[data-set]'); sets[0].checked=true; sets[0].dispatch('change');
const reps=document.querySelectorAll('[data-reps]'); reps[0].value='8'; reps[0].dispatch('input');
const carga=document.querySelectorAll('[data-carga]'); carga[0].value='40'; carga[0].dispatch('input');
const obs=document.querySelectorAll('[data-obs]'); obs[0].value='foi bem'; // sem evento: collect deve pegar
assert.ok(store['treino-kmz-session-v1'], 'sessão em andamento persistida (sobrevive a fechar o app)');
getEl('timer-start').click();
await new Promise(r=>setTimeout(r,1150));
getEl('timer-stop').click();
assert.match(getEl('session-area').innerHTML,/último real 1s/,'descanso real registrado');
getEl('session-finish').click();
const h=state().history[0];
assert.equal(h.volume,320); assert.equal(h.exercises[0].observacao,'foi bem');
assert.equal(h.exercises[0].descansoReal,1);
assert.equal(h.workoutId,'w-hipertrofia-A');
assert.equal(store['treino-kmz-session-v1'],undefined,'sessão limpa ao finalizar');
assert.match(getEl('history-list').innerHTML,/foi bem/,'observação visível no histórico');
assert.match(getEl('history-list').innerHTML,/descanso real 1s/,'descanso real visível no histórico');
await new Promise(r=>setTimeout(r,10));
assert.equal(getEl('modal-title').textContent,'Treino salvo');
getEl('modal-confirm').click(); await new Promise(r=>setTimeout(r,10));
// água: negativo corrige lançamento errado, sem ficar abaixo de zero
getEl('agua-input').value='-200'; getEl('agua-add').click();
assert.equal(Object.values(state().water)[0],300);
getEl('agua-input').value='-9999'; getEl('agua-add').click();
assert.equal(Object.values(state().water)[0],0);
// perfil altura em cm + modo claro + preset + cor livre
getEl('perfil-altura').value='164'; getEl('perfil-peso').value='66'; getEl('perfil-idade').value='18';
getEl('perfil-agua-meta').value='2800'; getEl('perfil-save').click();
assert.equal(state().profile.altura,1.64);
assert.equal(Object.values(state().weights)[0],66,'peso do perfil vira registro de hoje');
modes.find(m=>m.dataset.mode==='claro').click();
assert.equal(document.documentElement.dataset.theme,'claro');
swatches[1].click(); assert.equal(state().color,'#2563eb');
getEl('cor-input').value='#ff00ff'; getEl('cor-input').dispatch('input');
assert.equal(state().color,'#ff00ff');
getEl('theme-quick').click();
assert.equal(document.documentElement.dataset.theme,'escuro');
assert.ok(barCalls.system.at(-1)[0].startsWith('#'),'barras reaplicadas ao trocar modo/cor');
await new Promise(r=>setTimeout(r,10));
assert.equal(getEl('modal-title').textContent,'Perfil salvo','modal próprio no lugar do alert nativo');
assert.ok(!getEl('modal-backdrop').classList.contains('hidden'),'modal visível');
getEl('modal-confirm').click();
await new Promise(r=>setTimeout(r,10));
assert.ok(getEl('modal-backdrop').classList.contains('hidden'),'modal fecha no Entendi');

});
