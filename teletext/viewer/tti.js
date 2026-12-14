/* SPDX-License-Identifier: AGPL-3.0-only */
export function decodeRow(s, width=40) {
  let out="";
  for(let i=0;i<s.length;i++){
    let c=s.charCodeAt(i);
    if(c===27 && i+1<s.length && s.charCodeAt(i+1)>=64 && s.charCodeAt(i+1)<=95) c=s.charCodeAt(++i)-64;
    else if(c>=128 && c<=159)c-=128;
    out+=String.fromCharCode(c&127);
  }
  return width===null?out:out.slice(0,width).padEnd(width," ");
}
export function parseTTI(bytes,filename="") {
  const text=Array.from(bytes,b=>String.fromCharCode(b)).join("").replace(/^\xEF\xBB\xBF/,"");
  const result=[]; let current=null, seconds=8, description="";
  function finish(){if(current && current.hasRows)result.push(current);current=null;}
  for(const line of text.split(/\r\n|\n|\r/)){
    const comma=line.indexOf(","); if(comma<0)continue;
    const key=line.slice(0,comma),value=line.slice(comma+1);
    if(key==="DE"){description=value;continue;}
    if(key==="CT"){const [n,mode]=value.split(",");seconds=mode==="T"?Math.max(1,Math.min(120,Number(n)||8)):8;if(current)current.seconds=seconds;continue;}
    if(key==="PN"){
      finish();const match=value.trim().match(/^([1-8][0-9A-F]{2})([0-9A-F]{2})?$/i);
      if(match)current={number:match[1].toUpperCase(),sub:match[2]||"00",rows:Array(25).fill(" ".repeat(40)),links:[],seconds,description,filename,hasRows:false,enhanced:false};
      continue;
    }
    if(!current)continue;
    if(key==="SC")current.sub=value.trim();
    if(key==="FL")current.links=value.split(",").slice(0,4).map(x=>x.trim().toUpperCase());
    if(key==="OL"){
      const sep=value.indexOf(",");if(sep<0)continue;
      const row=Number(value.slice(0,sep));
      if(Number.isInteger(row)&&row>=0&&row<=24){current.rows[row]=decodeRow(value.slice(sep+1));if(row===0)current.header=decodeRow(value.slice(sep+1),null);current.hasRows=true;}
      else if(row>=25)current.enhanced=true;
    }
  }
  finish();return result;
}
