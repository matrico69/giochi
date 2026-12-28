// Quali cornici e podi escono dalla loro tela (e quindi si vedono tagliati)? Li ridisegna su una tela più larga e guarda i pixel fuori.
// node tools/controlla-tagli.js (serve Playwright)
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const css=['cornici','podi-sfondi'].map(f=>fs.readFileSync(__dirname + `/../css/${f}.css`,'utf8')).join('\n');
const L=[...css.matchAll(/^\.((?:cornice|podio)-[\w-]+) \{.*?(--cor|--pod-cima): url\("data:image\/svg\+xml,(.*?)"\)/gm)].map(m=>[m[1],decodeURIComponent(m[3])]);
const b=await chromium.launch();const p=await b.newPage();
console.log(L.length,await p.evaluate(async L=>{const o=[];for(const [k,s] of L){const vb=s.match(/viewBox='([^']+)'/)[1].split(' ').map(Number);const [x,y,w,h]=vb,m=20,S=3;const t=s.replace(/width='[\d.]+' height='[\d.]+' viewBox='[^']+'/,`width='${(w+2*m)*S}' height='${(h+2*m)*S}' viewBox='${x-m} ${y-m} ${w+2*m} ${h+2*m}'`);
const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(t);await im.decode();const c=new OffscreenCanvas((w+2*m)*S,(h+2*m)*S),g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let r={su:0,giu:0,sx:0,dx:0};
for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++)if(d[(j*c.width+i)*4+3]>60){const X=i/S-m,Y=j/S-m;r.su=Math.max(r.su,-Y);r.giu=Math.max(r.giu,Y-h);r.sx=Math.max(r.sx,-X);r.dx=Math.max(r.dx,X-w)}
const f=Object.entries(r).filter(([,v])=>v>.7).map(([a,v])=>a+' '+v.toFixed(1));if(f.length)o.push(k+': '+f.join(', '))}return o.join('\n')},L));await b.close()})()
