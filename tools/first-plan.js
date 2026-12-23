// first-plan.js: the ground floor of the sample house as a small drawing, for the first screen
const fs=require('fs'),vm=require('vm'),zlib=require('zlib'),c={console,atob,btoa};c.self=c;vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname + '/../homes.js','utf8')+';globalThis.H=Homes',c);
const D=c.H[0].D,f=D.floors.find(f=>f.rank===0),un=s=>{const b=Buffer.from(s,'base64');return new Int16Array(b.buffer,b.byteOffset,b.length>>1)};
const Q=2,q=v=>Math.round(v/Q); // 2 cm
function path(segs,close){ // joins segments that touch into one stroke
  let L=segs.map(s=>s.map(q)).filter(s=>s[0]!==s[2]||s[1]!==s[3]),out='',px=0,py=0,used=new Array(L.length).fill(false);const key=(x,y)=>x+','+y,at=new Map();L.forEach((s,i)=>{for(const k of[key(s[0],s[1]),key(s[2],s[3])])(at.get(k)||at.set(k,[]).get(k)).push(i);});
  const n=v=>v<0?''+v:' '+v;let started=false;
  for(let i=0;i<L.length;i++){if(used[i])continue;used[i]=true;let pts=[[L[i][0],L[i][1]],[L[i][2],L[i][3]]];for(;;){const e=pts[pts.length-1],j=(at.get(key(e[0],e[1]))||[]).find(j=>!used[j]);if(j===undefined)break;used[j]=true;const s=L[j];pts.push(s[0]===e[0]&&s[1]===e[1]?[s[2],s[3]]:[s[0],s[1]]);}
    // drop points in a straight run
    pts=pts.filter((p,k)=>{if(!k||k===pts.length-1)return true;const a=pts[k-1],b=pts[k+1];return (p[0]-a[0])*(b[1]-a[1])!==(p[1]-a[1])*(b[0]-a[0]);});
    out+='m'+(pts[0][0]-px)+n(pts[0][1]-py);let x=pts[0][0],y=pts[0][1],first=true;for(const p of pts.slice(1)){const dx=p[0]-x,dy=p[1]-y;out+=dx===0?'v'+dy:dy===0?'h'+dx:'l'+dx+n(dy);x=p[0];y=p[1];}px=x;py=y;}
  return out;}
const seg=a=>{const o=[];for(let i=0;i<a.length;i+=4)o.push([a[i],a[i+1],a[i+2],a[i+3]]);return o;};
const pens=f.ink.map(s=>path(seg(un(s)))),walls=f.walls.map(w=>w.map(r=>{let o='',x=0,y=0;r.forEach((p,i)=>{const X=q(p[0]*100),Y=q(p[1]*100);o+=i?(X===x?'V'+Y:Y===y?'H'+X:'L'+X+' '+Y):'M'+X+' '+Y;x=X;y=Y;});return o+'z';}).join('')).join('');
const all=[...f.foot,...(f.terr||[]).map(t=>t.p)].flatMap(s=>s[0]),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
process.stdout.write(JSON.stringify({box:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],walls,pens}));
