;(function(){try{fetch("/dsh-yg-workbench-puls/beat?stage=script",{cache:"no-store",keepalive:true})}catch(e){}})()
window.__ModuleLoader__.load({ id: "dsh-yg-workbench-puls", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
const React = require("react");
const h = React.createElement;
const C = [
".dswb-launch{position:fixed;z-index:9000;width:52px;height:52px;border-radius:13px;border:2px solid #fff;box-shadow:0 6px 20px rgba(0,0,0,.4);cursor:grab;touch-action:none;padding:0}",
".dswb-launch span{width:100%;height:100%;display:block;pointer-events:none;background:#ff9d3c;border-radius:11px}",
".dswb-panel{position:fixed;z-index:9001;width:420px;height:680px;max-width:calc(100vw - 16px);max-height:calc(100vh - 80px);background:#0f1115;border:1px solid #2a2f3a;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.55)}",
".dswb-head{display:flex;align-items:center;padding:8px;background:#171b22;color:#e7e9ee;font-size:13px;cursor:grab;touch-action:none;user-select:none}",
".dswb-head img{width:18px;height:18px;border-radius:4px}",
".dswb-head b{flex:1}",".dswb-close{background:none;border:0;color:#e7e9ee;font-size:20px;line-height:1;width:26px;height:26px;cursor:pointer;border-radius:6px}",".dswb-close:hover{background:#2a3140;color:#ff6b6b}",
".dswb-frame{flex:1;width:100%;border:0;background:#0f1115}",
].join("");
if(!document.getElementById("dswb-style")){var s=document.createElement("style");s.id="dswb-style";s.textContent=C;document.head.appendChild(s)}
function clamp(v,m){return Math.max(0,Math.min(m,v))}
var POS_KEY="dswb.pos.v1";
function validPos(p){return !!(p&&typeof p.x==="number"&&typeof p.y==="number"&&isFinite(p.x)&&isFinite(p.y))}
function clampBtn(p){return {x:clamp(p.x,Math.max(0,window.innerWidth-52)),y:clamp(p.y,Math.max(0,window.innerHeight-52))}}
function clampPanel(p){return {x:clamp(p.x,Math.max(0,window.innerWidth-420)),y:clamp(p.y,Math.max(0,window.innerHeight-48))}}
function readSavedPos(){try{var s=localStorage.getItem(POS_KEY);if(!s)return null;var p=JSON.parse(s);return p&&typeof p==="object"?p:null}catch(_){return null}}
function P(){
var _o=React.useState(false),open=_o[0],setOpen=_o[1];
var _b=React.useState(null),btn=_b[0],setBtn=_b[1];
var _p=React.useState(null),panel=_p[0],setPanel=_p[1];
var drag=React.useRef(null);
var pos=React.useRef({btn:null,panel:null,panelMoved:false});
var userMoved=React.useRef(false);
function savePos(){
  var cur=pos.current;if(!cur.btn)return;
  var payload={btn:cur.btn,panel:cur.panel||null,panelMoved:!!cur.panelMoved,ts:Date.now()};
  try{localStorage.setItem(POS_KEY,JSON.stringify(payload))}catch(_){}
  try{fetch("/dsh-yg-workbench-puls/ui-position",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload),keepalive:true}).catch(function(){})}catch(_){}
}
function applySaved(saved,fromServer){
  if(!saved)return;
  if(fromServer){var local=readSavedPos();if(local&&Number(local.ts||0)>Number(saved.ts||0))return}
  if(!validPos(saved.btn)&&!validPos(saved.panel))return;
  var nb=validPos(saved.btn)?clampBtn(saved.btn):(pos.current.btn||{x:window.innerWidth-64,y:window.innerHeight-64});
  var np=validPos(saved.panel)?clampPanel(saved.panel):pos.current.panel;
  pos.current={btn:nb,panel:np,panelMoved:!!saved.panelMoved};
  setBtn(nb);if(np)setPanel(np);
  if(fromServer){try{localStorage.setItem(POS_KEY,JSON.stringify(saved))}catch(_){}}
}
React.useEffect(function(){
  var saved=readSavedPos();
  if(saved&&(validPos(saved.btn)||validPos(saved.panel)))applySaved(saved,false);
  else{var b={x:window.innerWidth-64,y:window.innerHeight-64};pos.current={btn:b,panel:null,panelMoved:false};setBtn(b)}
  try{fetch("/dsh-yg-workbench-puls/ui-position",{cache:"no-store"}).then(function(r){return r.json()}).then(function(j){if(userMoved.current)return;applySaved(j&&j.pos,true)}).catch(function(){})}catch(_){}
  function onResize(){
    var cur=pos.current;if(!cur.btn)return;
    var nb=clampBtn(cur.btn);var np=cur.panel?clampPanel(cur.panel):null;
    pos.current={btn:nb,panel:np,panelMoved:cur.panelMoved};
    setBtn(nb);if(np)setPanel(np);
  }
  window.addEventListener("resize",onResize);
  return function(){window.removeEventListener("resize",onResize)}
},[]);
function down(k,e){var cur=k==="b"?btn:panel;if(!cur)return;drag.current={k:k,x:e.clientX,y:e.clientY,ox:cur.x,oy:cur.y,m:false};try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}}
function move(e){var d=drag.current;if(!d)return;var dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)>3||Math.abs(dy)>3){d.m=true;userMoved.current=true}if(d.k==="b"){var nb=clampBtn({x:d.ox+dx,y:d.oy+dy});pos.current.btn=nb;setBtn(nb)}else{var np=clampPanel({x:d.ox+dx,y:d.oy+dy});pos.current.panel=np;setPanel(np)}}
function up(e){var d=drag.current;if(!d)return;drag.current=null;
  if(d.k==="b"&&!d.m){
    var willOpen=!open;
    if(willOpen){
      var b=pos.current.btn||btn;
      var p=(pos.current.panelMoved&&pos.current.panel)?pos.current.panel:clampPanel({x:b.x-412,y:b.y-690});
      pos.current.panel=p;setPanel(p);
    }
    setOpen(willOpen);
    if(willOpen)savePos();
    return;
  }
  if(d.m){
    if(d.k==="p")pos.current.panelMoved=true;
    savePos();
  }
}
if(!btn)return null;
return h(React.Fragment,null,h("button",{className:"dswb-launch",style:{left:btn.x,top:btn.y},title:"橙长台 OrangeDesk(点一下开/关)",onPointerDown:function(e){down("b",e)},onPointerMove:move,onPointerUp:up,onPointerCancel:up},h("span",{style:{fontSize:"30px",lineHeight:"48px",textAlign:"center",width:"100%",display:"block"}},"🍊")),open?h("div",{className:"dswb-panel",style:{left:panel.x,top:panel.y}},h("div",{className:"dswb-head",onPointerDown:function(e){down("p",e)},onPointerMove:move,onPointerUp:up,onPointerCancel:up},h("span",{style:{fontSize:"30px",lineHeight:"48px",textAlign:"center",width:"100%",display:"block"}},"🍊"),h("b",null,"橙长台 · OrangeDesk"),h("button",{className:"dswb-close",title:"关闭",onPointerDown:function(e){e.stopPropagation()},onClick:function(){setOpen(false)}},"×")),h("iframe",{className:"dswb-frame",src:"/workbench"})):null)
}
exports.name="dsh-yg-workbench-puls";
exports.inject=["slots"];
exports.apply=function(ctx){if(ctx.slots&&ctx.slots.inject)ctx.slots.inject("shell.overlay",function(){return ctx.slots.register({name:"shell.overlay",id:"workbench",order:45,label:"Workbench"},P)})};
return module.exports;
} });
