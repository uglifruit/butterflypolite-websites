'use strict';
const $=id=>document.getElementById(id), pages=[...document.querySelectorAll('article')], links=[...document.querySelectorAll('nav a')], audio=$('player'),statusText=$('status'),zip=$('zip'), progress=$('progress');
const files=pages.map(()=>null), pdfs=[$('screen'),$('printpdf')];
let current=-1;
function play(){audio.play().catch(()=>{statusText.textContent='Press play to listen.'})}
function select(i,run=false,scroll=false){
 if(i<0||i>=pages.length)return;
 current=i;
 pages.forEach((p,j)=>{p.hidden=i!==j;if(i===j)links[j].setAttribute('aria-current','true');else links[j].removeAttribute('aria-current')});
 $('prev').disabled=!i;$('next').disabled=i===20;
 audio.pause();audio.hidden=!files[i];audio.removeAttribute('src');
 if(files[i])audio.src=files[i];
 audio.load();statusText.textContent=files[i]?'':'Audio is being prepared.';
 if(run&&files[i])play();
 if(scroll)$('reader').scrollIntoView()
}
function go(i,run,scroll=true){
 history.replaceState(null,'','#'+pages[i].id);select(i,run,scroll)
}
links.forEach((a,i)=>a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();go(i,true)});
$('prev').onclick=()=>go(current-1,!audio.paused);
$('next').onclick=()=>go(current+1,!audio.paused);
audio.onended=()=>{if(current<20)go(current+1,true,false)};
audio.onplaying=()=>statusText.textContent='';
audio.onerror=()=>{if(audio.hasAttribute('src'))statusText.textContent='This recording is unavailable. Please try again later.'};
function route(){if(location.hash==="#bath-attack")history.replaceState(null,"","#math-attack");let i=pages.findIndex(p=>p.id===location.hash.slice(1));if(i!==-1)select(i,false,true);else if(current<0)select(0)}
route();window.addEventListener('hashchange',route);
$('start').onclick=e=>{e.preventDefault();go(0,true)};
// In booklet order. Animated Turing is labelled Animated Turning on disk.
const recordings=[
  "Jamuary 02nd - Signal to Noise 7-5-13.MP3",
  "Jamuary 03rd - Modular vs Ableton.mp3",
  "Jamuary 04th - Unresolution, Modular and Piano.mp3",
  "Jamuary 05th - Ambient Grains.mp3",
  "Jamuary 07th - Reggae Lord.MP3",
  "Jamuary 08th - Open Hand.MP3",
  "Jamuary 09th - Count Me Out.mp3",
  "Jamuary 10th - Swung Low.MP3",
  "Jamuary 11th - Ambient Rings Of Saturn.mp3",
  "Jamuary 12th - Hawkins Things.mp3",
  "Jamuary 14th - Math Attack.mp3",
  "Jamuary 15th - Bouncing Outside.mp3",
  "Jamuary 16th - Prime C Shanty.mp3",
  "Jamuary 17th - Filling the Grid.mp3",
  "Jamuary 18th - Clangers Sci Fi.mp3",
  "Jamuary 19th - Animated Turning.mp3",
  "Jamuary 25th - Arabian Knights.mp3",
  "Jamuary 26th - Beauty And The Bleeps.mp3",
  "Jamuary 28th - Planes Grains and Automobiles.mp3",
  "Jamuary 29th - Underneath The Spreading Chestnut Bleep.mp3",
  "Jamuary 30th - Bop.mp3"
];
async function available(url){try{let r=await fetch(url,{method:'HEAD'});return r.ok&&!/text\/html/.test(r.headers.get('content-type')||'')}catch{return false}}
async function init(){
 await Promise.all(pdfs.map(async a=>a.hidden=!(await available(a.href))));
 await Promise.all(recordings.map(async (name,i)=>{
   const url='audio/'+encodeURIComponent(name);
   if(await available(url))files[i]=url;
 }));
 if(files[current])select(current);
 else statusText.textContent='This recording is not yet available.';

 if(files[0])$('start').textContent='Play album';
 const ready=files.every(Boolean);
 zip.hidden=!ready;
 progress.textContent=ready?'The ZIP includes all 21 MP3s'+(pdfs.every(a=>!a.hidden)?' and both booklet PDFs.':'.'):pdfs.some(a=>!a.hidden)?'The ZIP will be available when all 21 recordings are online.':'Downloads will appear here as the files become available.'
}
init();
// Store compressed audio as-is in a standard ZIP with CRC-32.
const table=Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);return c});
function crc(data){let c=-1;for(let i=0;i<data.length;i++)c=table[(c^data[i])&255]^(c>>>8);return (c^-1)>>>0}
function bytes(...fields){const out=[];for(let [n,size] of fields)while(size--){out.push(n&255);n>>>=8}return new Uint8Array(out)}
async function archive(items){
 const parts=[],directory=[];let offset=0,size=0;
 for(const [i,[url,title]] of items.entries()){
 progress.textContent='Preparing ZIP · '+(i+1)+' of '+items.length;
 let r=await fetch(url);if(!r.ok||/text\/html/.test(r.headers.get('content-type')||''))throw Error();
 let data=new Uint8Array(await r.arrayBuffer()),name=new TextEncoder().encode(title),len=data.length;
 if(!len||offset+len>4000000000)throw Error();
 const info=bytes([20,2],[2048,2],[0,2],[0,2],[23585,2],[crc(data),4],[len,4],[len,4],[name.length,2],[0,2]);
 parts.push(bytes([0x04034b50,4]),info,name,new Blob([data]));
 directory.push(bytes([0x02014b50,4],[20,2]),info,new Uint8Array(10),bytes([offset,4]),name);
 size+=46+name.length;offset+=30+name.length+len
 }
 return new Blob([...parts,...directory,bytes([0x06054b50,4],[0,4],[items.length,2],[items.length,2],[size,4],[offset,4],[0,2])],{type:'application/zip'})
}
zip.onclick=async()=>{
 zip.disabled=true;
 try{
 const items=files.map((url,i)=>[url,String(i+1).padStart(2,'0')+' - '+pages[i].querySelector('h3').textContent.replace(/:/g,'-')+'.mp3']);
 for(const a of pdfs)if(!a.hidden)items.push([a.href,a.getAttribute('href')]);
 const blob=await archive(items),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Twenty One Space Pilots.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),120000);progress.textContent='ZIP ready. If the download did not start, try again.'
 }catch{progress.textContent='Could not complete the ZIP. Please retry on a stable connection.'}finally{zip.disabled=false}
};