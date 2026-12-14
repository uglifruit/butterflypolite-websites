/* SPDX-License-Identifier: AGPL-3.0-only */
import {parseTTI} from "./tti.js";
const $=id=>document.getElementById(id);
const pages=new Map(), files=new Map();
const valid=n=>/^[1-8][0-9A-F]{2}$/.test(n);
let display, number="100", sub=0, held=false, revealed=false, timer, digits="", digitTimer, loading=true, errors=0, discoveryWarning="";
const demo=[
"\x06ANDY JENKINSON       ART SERVICE",
"",
"\x03         TELETEXT RECEIVER",
"",
"\x02    Gallery in preparation",
"",
"\x07    Original TTI pages will appear",
"    here when added to the service.",
"",
"\x06    Type three digits to tune in.",
"",
"\x11"+String.fromCharCode(127).repeat(10)+"\x12"+String.fromCharCode(127).repeat(10)+"\x16"+String.fromCharCode(127).repeat(10),
"",
"\x07    This is a receiver test page."
];
function add(bytes,name,url){
 const found=parseTTI(bytes,name);
 if(!found.length)throw Error("No valid PN and OL records: "+name);
 for(const page of found){
  const list=pages.get(page.number)||[];
  const previous=list.findIndex(p=>p.sub===page.sub);
  if(previous>=0)list[previous]=page;else list.push(page);
  list.sort((a,b)=>a.sub.localeCompare(b.sub,undefined,{numeric:true}));
  pages.set(page.number,list);
  if(url)files.set(page.filename,url);
 }
}
function updateCatalog(){
 const values=[...new Set(["100",...pages.keys()])].sort();
 $("catalog").replaceChildren(...values.map(n=>new Option(n,n)));
 $("catalog").value=number;
}
function schedule(){
 clearTimeout(timer);
 const list=pages.get(number)||[];
 if(!held&&list.length>1)timer=setTimeout(()=>{sub=(sub+1)%list.length;draw();},list[sub].seconds*1000);
}
function draw(){
 if(!display)return;
 const list=pages.get(number)||[],p=list[sub];
 const rows=Array(25).fill("");
 if(p){
  rows.splice(0,25,...p.rows);
  if(!rows[0].trim())rows[0]="P"+number+"   ANDY JENKINSON";
 }else if(number==="100"){
  demo.forEach((r,i)=>rows[i]=r);
  if(pages.size){rows[4]="\x02    Select a page below:";const nums=[...pages.keys()].sort();for(let i=0;i<Math.min(nums.length,60);i+=6)rows[6+i/6]="\x06    "+nums.slice(i,i+6).join("  ");}
 }else{rows[0]="P"+number+"   ANDY JENKINSON";rows[10]="\x03          PAGE NOT FOUND";rows[12]="\x07         Try page 100";}
 display.setPageRows(rows);
 if(revealed){display.toggleReveal();}
 $("readout").textContent="P"+number+(list.length>1?" "+(sub+1)+"/"+list.length:"");
 $("screen").setAttribute("aria-label","Teletext page "+number+(p?.description?" — "+p.description:""));
 $("status").textContent=(loading?"Scanning artwork folder…":p?(p.description||p.filename)+(p.enhanced?" · enhancement packets not decoded":""):number==="100"?(pages.size?pages.size+" artwork pages available":"No artwork loaded yet"):"Page unavailable")+(errors?" · "+errors+" file(s) could not load":"")+(discoveryWarning?" · "+discoveryWarning:"");
 document.querySelectorAll("[data-fast]").forEach((b,i)=>{const n=p?.links[i];b.disabled=!n||!valid(n)||n==="8FF";b.title=b.disabled?"No link":"Page "+n;});
 $("subprev").disabled=$("subnext").disabled=list.length<2;
 const dl=$("download"),url=p&&files.get(p.filename);
 dl.hidden=!url;if(url){dl.href=url;dl.download=p.filename;}
 $("catalog").value=number;
 schedule();
}
function tune(n,write=true){
 n=String(n).toUpperCase();if(!valid(n))return;
 number=n;sub=0;digits="";clearTimeout(digitTimer);revealed=false;$("reveal").setAttribute("aria-pressed","false");
 if(write&&location.hash!=="#"+n)history.pushState(null,"","#"+n);
 draw();
 // Conventional filenames remain usable even if GitHub's public API is unavailable.
 if(!pages.has(n)&&!loading)loadDirect(n);
}
const tried=new Set();
async function loadDirect(n){
 if(tried.has(n))return;tried.add(n);
 try{await loadFile(n+".tti");updateCatalog();if(number===n)draw();}catch{}
}
function key(k){
 if(k==="Clear"){digits="";clearTimeout(digitTimer);draw();return;}
 if(k==="Enter"){if(digits.length===3)tune(digits);return;}
 if(!/^[0-9]$/.test(k))return;
 if(!digits&&k==="0")return;
 digits+=k;
 $("readout").textContent="P"+digits.padEnd(3,"-");
 clearTimeout(digitTimer);
 if(digits.length===3){const n=digits;digits="";if(valid(n))tune(n);else draw();}
 else digitTimer=setTimeout(()=>{digits="";draw();},3000);
}
function step(d){
 const all=[...new Set(["100",...pages.keys()])].sort();
 const idx=all.indexOf(number);
 tune(all[(idx<0?(d>0?0:all.length-1):(idx+d+all.length)%all.length)]);
}
async function loadFile(name){
 const url=new URL("pages/"+encodeURIComponent(name),location.href);
 url.hash="";const r=await fetch(url,{cache:"no-cache"});
 if(!r.ok)throw Error("HTTP "+r.status);
 add(new Uint8Array(await r.arrayBuffer()),name,url.href);
}
async function discover(){
 let names=[];
 try{
  const r=await fetch("https://api.github.com/repos/uglifruit/butterflypolite-websites/contents/teletext/viewer/pages?ref=pages-preview",{cache:"no-cache"});
  if(!r.ok)throw Error("HTTP "+r.status);
  const entries=await r.json();if(!Array.isArray(entries))throw Error("Invalid listing");
  names=entries.filter(e=>e.type==="file"&&/\.tti$/i.test(e.name)).map(e=>e.name);
 }catch{
  try{const r=await fetch("pages.json",{cache:"no-cache"});if(!r.ok)throw Error();names=await r.json();if(!Array.isArray(names))throw Error();discoveryWarning="Using backup file list";}catch{discoveryWarning="Automatic file listing unavailable";}
 }
 names=[...new Set(names)].filter(n=>typeof n==="string"&&/^[^/\\]+\.tti$/i.test(n));
 for(let i=0;i<names.length;i+=8){
  await Promise.all(names.slice(i,i+8).map(async n=>{try{await loadFile(n);}catch{errors++;}}));
 }
 loading=false;updateCatalog();draw();if(!pages.has(number))loadDirect(number);
}
document.querySelectorAll("[data-key]").forEach(b=>b.onclick=()=>key(b.dataset.key));
document.querySelectorAll("[data-fast]").forEach(b=>b.onclick=()=>{const n=pages.get(number)?.[sub]?.links[Number(b.dataset.fast)];if(n)tune(n);});
$("index").onclick=()=>tune("100");
$("prev").onclick=()=>step(-1);$("next").onclick=()=>step(1);
$("random").onclick=()=>{const nums=[...pages.keys()].filter(n=>n!==number);if(nums.length)tune(nums[Math.floor(Math.random()*nums.length)]);};
$("catalog").onchange=e=>tune(e.target.value);
$("hold").onclick=()=>{held=!held;$("hold").setAttribute("aria-pressed",String(held));schedule();};
function stepSub(d){const len=pages.get(number)?.length||0;if(len>1){sub=(sub+d+len)%len;draw();}}
$("subprev").onclick=()=>stepSub(-1);$("subnext").onclick=()=>stepSub(1);
$("reveal").onclick=()=>{if(!display)return;revealed=!revealed;display.toggleReveal();$("reveal").setAttribute("aria-pressed",String(revealed));};
$("fullscreen").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($("receiver").requestFullscreen)await $("receiver").requestFullscreen();else $("status").textContent="Fullscreen not supported in this browser.";}catch{$("status").textContent="Fullscreen unavailable.";}};
$("local").onchange=async e=>{let first;for(const f of e.target.files){try{const b=new Uint8Array(await f.arrayBuffer());first??=parseTTI(b,f.name)[0]?.number;add(b,f.name,null);}catch{errors++;}}updateCatalog();if(first)tune(first);else draw();};
window.addEventListener("keydown",e=>{if(e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(/^\d$/.test(e.key)||e.key==="Escape"){e.preventDefault();key(e.key==="Escape"?"Clear":e.key);}else if(e.key==="ArrowLeft"){e.preventDefault();step(-1);}else if(e.key==="ArrowRight"){e.preventDefault();step(1);}});
window.addEventListener("hashchange",()=>tune(location.hash.slice(1)||"100",false));
try{
 const {Teletext}=await import("https://cdn.jsdelivr.net/npm/@techandsoftware/teletext@0.14.0/dist/teletext.min.js");
 display=Teletext();display.addTo("#screen");display.setDefaultG0Charset("g0_latin__english");display.setFont("monospace");
 const start=location.hash.slice(1).toUpperCase();tune(valid(start)?start:"100",false);await discover();
}catch(e){$("status").textContent="Receiver could not start: "+e.message;}
