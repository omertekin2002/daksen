// MOTIVE: UNKNOWN. Every frame is a pure function of the beat number, so renders are repeatable.
// 120 BPM, 30 fps: 1 beat = 15 frames, 1 bar = 4 beats. Beat 0 is the first frame.
const W=1080,H=1920,K='#0b0b0a',B='#ece7da',A='#ffb000',R='#e0341c',G='#8c877b';
const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
const TAU=Math.PI*2,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const outE=t=>t>=1?1:1-Math.pow(2,-10*cl(t)),inE=t=>t<=0?0:Math.pow(2,10*cl(t)-10),io=t=>{t=cl(t);return t*t*(3-2*t)};
const back=t=>{t=cl(t);const s=2.2;return 1+(s+1)*Math.pow(t-1,3)+s*Math.pow(t-1,2)};
const rnd=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error(s));i.src='assets/'+s});
const I={};
const mk=(w,h,f)=>{const k=document.createElement('canvas');k.width=w;k.height=h;f(k.getContext('2d'),w,h);return k};

// ---------- type
const AN='Anton',PM='"IBM Plex Mono"';
const font=(s,f=AN)=>`${f===PM?700:400} ${s}px ${f}`;
function width(t,s,f=AN){c.font=font(s,f);return c.measureText(t).width}
const fit=(t,w,f=AN)=>w/width(t,100,f)*100;
const CAP=.862;                                    // Anton cap height / font size (measured below)
let capA=CAP;
function text(t,x,y,s,o={}){c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);c.scale(o.sx??1,o.sy??1);c.globalAlpha*=o.a??1;
 c.font=font(s,o.f);c.textAlign=o.al??'center';c.textBaseline='alphabetic';
 if(o.glow){c.shadowColor=o.glow;c.shadowBlur=o.gb??40}
 if(o.st){c.lineJoin='round';c.lineWidth=o.sw??18;c.strokeStyle=o.st;c.strokeText(t,0,0)}
 if(o.line){c.lineWidth=o.lw??3;c.strokeStyle=o.c??B;c.strokeText(t,0,0)}else{c.fillStyle=o.c??B;c.fillText(t,0,0)}c.restore()}
// Stack of lines, each fitted to the same width. Returns the layout so highlights can follow it.
function lay(lines,w,y,gap=26,max=520){let out=[];for(const L of lines){const t=typeof L==='string'?L:L.t,lw=L.w??w;
  const s=Math.min(fit(t,lw),L.max??max),dia=/[İÖÜĞÇ]/.test(t)?s*.17:0,ced=/[ŞÇ]/.test(t)?s*.13:0,h=s*capA;y+=dia;out.push({t,s,x:W/2,y:y+h,top:y,h,w:width(t,s),c:L.c,o:L.o});y+=h+gap+ced}out.end=y-gap;return out}
const put=(L,o={})=>L.forEach(l=>text(l.t,l.x,l.y,l.s,{c:l.c,...o,...l.o}));
const plate=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
function tag(t,y=1500,o={}){const L=[].concat(t),s=o.s??36;c.save();L.forEach((l,i)=>{const w=width(l,s,PM)+36,yy=y+i*(s*1.42);
  if(o.bg!==null)plate(W/2-w/2,yy-s*1.02,w,s*1.42,o.bg??K);text(l,W/2,yy,s,{f:PM,c:o.c??A})});c.restore()}
function about(x,y,s,r,f){c.save();c.translate(x,y);c.scale(s,s);c.rotate(r);c.translate(-x,-y);f();c.restore()}
const slam=(b,t0,d=.3,from=1.7)=>b<t0?null:mix(from,1,outE((b-t0)/d));
const at=(b,t0,x,y,f,from=1.7,d=.3)=>{const s=slam(b,t0,d,from);if(s)about(x,y,s,0,()=>{c.globalAlpha=cl((b-t0)/.08+.35);f();c.globalAlpha=1})};

// ---------- textures and stamps
let paper,stampC,stampN,stampG,mos;
function mkStamp(lines,col,fill){const s=150,pad=46;const w=Math.max(...lines.map(l=>width(l,s)))+pad*2,lh=s*(/[ŞÇ]/.test(lines[0])?1.38:1.17),h=(lines.length-1)*lh+s*1.17+pad*1.55;
 return mk(Math.ceil(w+20),Math.ceil(h+20),(g,CW,CH)=>{g.translate(10,10);g.lineWidth=13;g.strokeStyle=g.fillStyle=col;
  if(fill)g.fillRect(0,0,w,h);else{g.fillStyle='rgba(236,231,218,.93)';g.fillRect(0,0,w,h);g.fillStyle=col;g.strokeRect(6.5,6.5,w-13,h-13);g.lineWidth=4;g.strokeRect(22,22,w-44,h-44)}
  g.font=font(s);g.textAlign='center';g.fillStyle=fill?B:col;lines.forEach((l,i)=>g.fillText(l,w/2,pad*.78+s*capA+i*lh+(/[İÖÜĞÇ]/.test(lines[0])?10:4)));
  g.globalCompositeOperation='destination-out';const r=rnd(7);for(let i=0;i<1500;i++){g.globalAlpha=r()*.55;g.beginPath();g.arc(r()*w,r()*h,r()*r()*4.2,0,TAU);g.fill()}})}
function stamp(k,x,y,w,rot,b,t0,a=1){if(b<t0)return;const s=mix(2.3,1,outE((b-t0)/.22))*w/k.width;c.save();c.globalAlpha=a*cl((b-t0)/.06+.3);c.translate(x,y);c.rotate(rot);c.scale(s,s);c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=30;c.drawImage(k,-k.width/2,-k.height/2);c.restore()}
function bg(col){c.fillStyle=col;c.fillRect(0,0,W,H)}
function rays(x,y,n,rot,c1,a){c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=c1;c.globalAlpha=a;for(let i=0;i<n;i++){c.beginPath();c.moveTo(0,0);const q=TAU/n;c.arc(0,0,2400,i*q,i*q+q/2);c.fill()}c.restore()}
function dots(col,y0,y1,a){c.fillStyle=col;c.globalAlpha=a;for(let j=0;j<70;j++)for(let i=-1;i<40;i++){const y=j*28,r=11*cl((y-y0)/(y1-y0));if(r>.6){c.beginPath();c.arc(i*28+(j%2)*14,y,r,0,TAU);c.fill()}}c.globalAlpha=1}
// portrait placement: source point (sx,sy) lands on screen (x,y) at scale s
const pic=(im,sx,sy,x,y,s,a=1)=>{c.save();c.globalAlpha*=a;c.imageSmoothingQuality='high';c.drawImage(im,x-sx*s,y-sy*s,1348*s,2112*s);c.restore()};
const FR={s:1.25,x:-215,y:0},STALL=868;

// ---------- the dossier card (bars 3 and 24)
function card(photo){c.save();c.shadowColor='#000';c.shadowBlur=80;c.drawImage(paper,0,0,860,1390,110,190,860,1390);c.restore();
 c.strokeStyle='#12110f';c.lineWidth=4;c.strokeRect(134,214,812,1342);
 text('SUBJECT FILE',170,282,40,{f:PM,c:'#12110f',al:'left'});text('89-A',910,282,40,{f:PM,c:'#12110f',al:'right'});plate(170,302,740,4,'#12110f');
 const h=photo?830:830,w=h*1348/2112;plate(540-w/2-10,330,w+20,h+20,'#12110f');
 if(photo){c.imageSmoothingQuality='high';c.drawImage(I.orig,540-w/2,340,w,h)}else{c.save();c.globalAlpha=.5;for(let i=0;i<20;i++)plate(540-w/2,340+i*42,w,2,'#2b2924');c.restore();text('?',540,880,330,{c:'#3a3731'})}}
const field=(l,y,f)=>{text(l,170,y,50,{f:PM,c:'#12110f',al:'left'});f()};

// ---------- static geometry
const nodes=(()=>{const r=rnd(40),p=[];while(p.length<40){const q=[120+r()*840,850+r()*560];if(p.every(o=>Math.hypot(o[0]-q[0],o[1]-q[1])>74))p.push(q)}return p})();
const D=(i,j)=>Math.hypot(nodes[i][0]-nodes[j][0],nodes[i][1]-nodes[j][1]);
const tour=(()=>{let t=[0],l=new Set(nodes.map((_,i)=>i));l.delete(0);while(l.size){let e=t.at(-1),n=[...l].sort((a,z)=>D(e,a)-D(e,z))[0];t.push(n);l.delete(n)}
 let g=true;while(g){g=false;for(let i=0;i<39;i++)for(let j=i+2;j<40;j++){const a=t[i],b=t[i+1],x=t[j],y=t[(j+1)%40];if(a===y)continue;if(D(a,x)+D(b,y)<D(a,b)+D(x,y)-1e-6){t=[...t.slice(0,i+1),...t.slice(i+1,j+1).reverse(),...t.slice(j+1)];g=true}}}return t})();
const mess=(()=>{const r=rnd(4);return nodes.map((_,i)=>i).sort(()=>r()-.5)})();
function path(t,k,col,w){const n=k*40;c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.beginPath();for(let i=0;i<=Math.min(40,Math.ceil(n));i++){let p=nodes[t[i%40]];if(i>n){const q=nodes[t[(i-1)%40]],f=n-(i-1);p=[mix(q[0],p[0],f),mix(q[1],p[1],f)]}i?c.lineTo(...p):c.moveTo(...p)}c.stroke()}
const drawNodes=(k,col)=>nodes.forEach((p,i)=>{const s=back(cl(k*40-i,0,3)/3);if(k*40>i){c.fillStyle=col;c.beginPath();c.arc(p[0],p[1],13*s,0,TAU);c.fill()}});
const stars=(()=>{const r=rnd(12);return Array.from({length:330},()=>[(r()-.5)*2,(r()-.5)*2,r()])})();
const swarm=Array.from({length:2521},(_,i)=>{const a=i*2.399963,q=Math.sqrt((i+.5)/2521);return[Math.cos(a)*q,Math.sin(a)*q]});
const STAR=swarm.reduce((m,p,i)=>Math.hypot(p[0]-.2,p[1]-.62)<Math.hypot(swarm[m][0]-.2,swarm[m][1]-.62)?i:m,0); // the one amber dot, kept clear of the text
const pins=(()=>{const r=rnd(77),p=[];for(let i=0;i<4000&&p.length<21;i++){const low=p.length%2===0,x=70+r()*940,y=low?1625+r()*230:170+r()*170;if(p.every(o=>Math.hypot(o[0]-x,o[1]-y)>128))p.push([x,y,p.length%3,r()*.25,.8+r()*.35])}return p})();
const bubbles=(()=>{const r=rnd(5);return Array.from({length:90},()=>[r()*W,r(),10+r()*r()*62,.5+r()])})();

// ---------- scenes. b = global beat, t = beats since the scene started
const typed=(s,b,t0,first,step)=>s.slice(0,cl(Math.floor((((b-t0)/2)-first)/step)+1,0,s.length));
const cur=b=>(b*1)%1<.5?'_':' ';
function motive(b,word,zoom){bg(K);about(540,900,zoom,0,()=>{text('MOTIVE:',132,860,170,{f:PM,al:'left'});text(word,132,1070,170,{f:PM,al:'left',c:A,glow:'rgba(255,176,0,.55)',gb:36})})}
const S=[
[0,b=>{ // 1. the hook
  about(540,960,1+b*.016,-.012,()=>{c.drawImage(paper,-120,-120,W+240,H+240);const L=lay(['FACILITIES','UNDER','IMMINENT','ATTACK'],880,300,34);
  L.forEach((l,i)=>{const k=io((b-.12-i*.42)/.42);c.fillStyle=A;c.globalCompositeOperation='multiply';c.beginPath();const x=l.x-l.w/2-30,w=(l.w+60)*k;c.moveTo(x,l.top-12);c.lineTo(x+w,l.top-18+i%2*8);c.lineTo(x+w+(k?10:0),l.y+10);c.lineTo(x-6,l.y+14);c.fill();c.globalCompositeOperation='source-over'});put(L,{c:'#12110f'})})}],
[4,(b,t)=>{ // 2. it is his CV
  bg('#161512');const k=outE(t/.75),v=mix(6.6,2.72,k)*(1+t*.006),px=mix(330,246,k),x0=540-px*v,y0=mix(900,700,k)-149*v;
  c.save();c.shadowColor='#000';c.shadowBlur=70;c.imageSmoothingQuality='high';c.fillStyle='#fff';c.fillRect(x0,y0,595.3*v,842*v);c.restore();c.drawImage(I.cv,x0,y0,595.3*v,842*v);
  c.globalCompositeOperation='multiply';plate(x0,y0,595.3*v,842*v,'#ece7da');plate(x0+258*v,y0+142.6*v,142*v,12.6*v,A);c.globalCompositeOperation='source-over';
  const g=c.createLinearGradient(0,y0+165*v,0,y0+300*v);g.addColorStop(0,'rgba(11,11,10,0)');g.addColorStop(1,'rgba(11,11,10,.86)');c.fillStyle=g;c.fillRect(0,y0+165*v,W,H);
  stamp(stampC,540,1010,780,-.10,b,4.6,b<6?1:.38);
  if(b>=6){c.strokeStyle=B;c.lineWidth=16;c.beginPath();c.moveTo(170,1062);c.lineTo(mix(170,915,outE((b-6)/.25)),952);c.stroke()}
  stamp(stampN,540,1290,900,-.05,b,6.06);if(b>=6.3)tag('FROM A REAL CO-WRITTEN PAPER',1530)}],
[8,(b,t)=>{ // 3. the file
  bg('#141311');const z=1+inE((b-11.3)/.7)*2.2;about(540,1480,z,0,()=>{c.save();c.translate(0,mix(420,0,outE(t/.6)));card(false);
  field('SUBJECT:',1282,()=>plate(470,1226,440,74,'#12110f'));if(b>=10)field('OCCUPATION:',1412,()=>at(b,10,740,1385,()=>text('HOCA',740,1432,128,{c:R}),2));
  if(b>=11)text('MOTIVE:',170,1520,50,{f:PM,c:'#12110f',al:'left'});c.restore()})}],
[12,(b,t)=>{const w=typed('UNKNOWN',b,12,.06,.0625);motive(b,w+(t<1.2?'_':cur(b)),1+t*.02)}],
[16,(b,t)=>{ // 5. first contact
  bg('#140c00');c.strokeStyle='rgba(255,176,0,.10)';c.lineWidth=2;for(let i=0;i<=12;i++){c.beginPath();c.moveTo(i*90,0);c.lineTo(i*90,H);c.stroke()}for(let i=0;i<=22;i++){c.beginPath();c.moveTo(0,i*90);c.lineTo(W,i*90);c.stroke()}
  const gl={c:A,glow:'rgba(255,160,0,.75)',gb:46};
  if(b<18){text('FIRST CONTACT:',540,700,104,{f:PM,...gl});at(b,16.1,540,1050,()=>text('1992',540,1200,500,gl),1.35)}
  else{const q=b-18,I0=[885,640],N0=[195,560],k=outE(q/.8);c.strokeStyle=A;c.lineWidth=9;c.shadowColor=A;c.shadowBlur=30;c.beginPath();for(let i=0;i<=60*k;i++){const f=i/60,x=mix(I0[0],N0[0],f),y=mix(I0[1],N0[1],f)-Math.sin(f*Math.PI)*230;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
   for(const[p,n,s]of[[I0,'ISTANBUL',1],[N0,'NEW YORK',k>.96?1:0]]){if(!s)continue;c.fillStyle=A;c.beginPath();c.arc(p[0],p[1],19+6*Math.sin(b*TAU),0,TAU);c.fill()}c.shadowBlur=0;
   text('ISTANBUL',I0[0]+10,730,38,{f:PM,c:A});if(k>.96)text('NEW YORK',N0[0]+10,650,38,{f:PM,c:A});
   put(lay(['STRANGERS.','NEW YORK.'],860,860,44),gl);tag('HIS FIRST ONLINE CHAT',1500,{bg:'#140c00'})}}],
[20,(b,t)=>{ // 6. traffic lights, played straight
  bg(K);const on=b<22.4?0:b<23?1:2,cols=['#ff3a20',A,'#35e06a'];const X=540,Y=[330,530,730];
  c.save();c.fillStyle=cols[on];c.globalAlpha=.16;c.filter='blur(90px)';c.beginPath();c.arc(X,Y[on],330,0,TAU);c.fill();c.restore();
  c.fillStyle='#23211d';c.beginPath();c.roundRect(X-125,210,250,640,48);c.fill();c.strokeStyle='#4a463d';c.lineWidth=6;c.stroke();
  Y.forEach((y,i)=>{c.save();c.beginPath();c.arc(X,y,82,0,TAU);if(i===on){c.fillStyle=cols[i];c.shadowColor=cols[i];c.shadowBlur=70}else c.fillStyle='#121110';c.fill();c.restore();c.strokeStyle='#0b0b0a';c.lineWidth=8;c.beginPath();c.arc(X,y,88,Math.PI*1.05,Math.PI*1.95);c.stroke()});
  if(b<22)put(lay(['MECİDİYEKÖY,',{t:'1994',max:330,c:A}],880,910,40));else{const k=outE((b-22)/.3),q=mix(420,0,k),x=X-190-q,y=170-q,w=380+2*q,h=720+2*q,l=74;c.strokeStyle=B;c.lineWidth=10;c.beginPath();for(const[a,d,sx,sy]of[[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){c.moveTo(a+sx*l,d);c.lineTo(a,d);c.lineTo(a,d+sy*l)}c.stroke();
   put(lay([{t:'TARGET:',w:470,c:A},'TRAFFIC LIGHTS'],880,955,40));tag('CO-WRITTEN PAPER',1500)}}],
[24,(b,t)=>{ // 7. the low point: a saddle, because the talk was about saddle points
  bg(K);c.save();c.translate(540,1190);const a=.7+t*.035,P=(x,y)=>{const z=(x*x-y*y)*200,X=x*Math.cos(a)-y*Math.sin(a),Y=x*Math.sin(a)+y*Math.cos(a);return[X*470,Y*215-z]};c.strokeStyle=G;c.globalAlpha=.55;c.lineWidth=2.5;
  for(let i=-8;i<=8;i++)for(const s of[0,1]){c.beginPath();for(let j=-20;j<=20;j++){const p=s?P(i/8*1.25,j/20*1.25):P(j/20*1.25,i/8*1.25);j>-20?c.lineTo(...p):c.moveTo(...p)}c.stroke()}
  const u=cl((t-1)/2.9),q=P(Math.sin(t*5)*.09*(1-u),u*u*1.7);c.globalAlpha=1;c.fillStyle=A;c.beginPath();c.arc(q[0],q[1]-30,32,0,TAU);c.fill();c.restore();
  put(lay(['ANATOMY','OF A SCIENTIFIC','FAILURE'],880,215,40),{st:K,sw:26});tag('FROM A REAL TALK TITLE, 1997',1500,{bg:null})}],
[28,(b,t)=>{ // 8. loading, stalled just above the laugh
  bg(K);if(b>=31)return;const n=Math.min(9,Math.floor(t/.21)+1),h=STALL/9;for(let i=0;i<n;i++){const m=t-i*.21>.5?mos[1]:mos[0];c.drawImage(m,0,i*h,W,h+1,0,i*h,W,h+1)}
  c.fillStyle=A;c.fillRect(0,n*h,W,6);const pc=Math.min(45,n*5);
  text('LOADING',110,1090,104,{f:PM,c:A,al:'left'});text('SUBJECT'+'...'.slice(0,1+Math.floor(t*3)%3),110,1210,104,{f:PM,c:A,al:'left'});
  c.strokeStyle=A;c.lineWidth=6;c.strokeRect(110,1270,860,60);plate(122,1282,836*pc/100,36,A);text(pc+'%',970,1420,64,{f:PM,c:A,al:'right'})}],
[32,(b,t)=>{ // 9. the drop
  if(b<33){pic(I.scene,0,0,FR.x,FR.y,FR.s*1);return}
  const name=(s,y,w)=>{const L=lay([s],w,y);put(L,{c:A,st:K,sw:34})};
  if(b<34){bg(A);dots('#c97f00',500,1900,1);const z=1.42+(b-33)*.04;pic(I.half,600,600,560,615,z);at(b,33,540,1330,()=>name('PROF.',1165,760),1.4)}
  else if(b<35){bg(K);const q=b-34;for(let i=5;i>0;i--)pic(I.out,640,900,560+i*46*outE(q/.5)*(i%2?1:-1),860,1.02+i*.05,.16*(6-i)/3);pic(I.out,640,900,560,860,1.02);pic(I.cut,640,900,560,860,1.02);at(b,34,540,1300,()=>name('DENİZ',1080,900),1.4)}
  else{const q=b-35;bg(B);rays(560,760,28,q*.08,'#d6cfbd',1);c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=50;pic(I.cut,640,900,560,850,1.0+q*.03);c.restore();at(b,35,540,1300,()=>{text('PROF. DENİZ',540,1080,150,{c:A,st:K,sw:26});name('AKSEN',1110,900)},1.4)}}],
[36,(b,t)=>{ // 10. literally in the Legend class
  bg(K);c.save();c.globalAlpha=.13;for(let i=0;i<9;i++)text('EFSANE EFSANE EFSANE',540+((i%2?1:-1)*(t*90-200)),190+i*215,220,{line:1,lw:3,c:B});c.restore();
  const s=fit('EFSANE',940);at(b,36,540,480,()=>text('EFSANE',540,710,s,{sy:490/(s*capA)}),1.5);const s2=fit('-89-A',900);at(b,37,540,920,()=>text('-89-A',540,1090,s2,{c:A,sy:335/(s2*capA)}),1.9);
  stamp(stampG,540,1345,690,-.06,b,38.04)}],
[40,(b,t)=>{ // 11. two armies of very polite delivery vans
  bg('#12110f');c.strokeStyle='#2c2a25';c.lineWidth=3;c.setLineDash([46,34]);for(let i=0;i<=4;i++){c.beginPath();c.moveTo(0,830+i*150);c.lineTo(W,830+i*150);c.stroke()}c.setLineDash([]);
  const van=(x,y,d,col)=>{c.save();c.translate(x,y);c.scale(d*.92,.92);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(-84,26,176,10);c.fillStyle=col;c.fillRect(-84,-48,116,72);c.beginPath();c.moveTo(36,-30);c.lineTo(66,-30);c.lineTo(88,-4);c.lineTo(88,24);c.lineTo(36,24);c.fill();c.fillStyle=K;c.beginPath();c.moveTo(46,-22);c.lineTo(62,-22);c.lineTo(76,-4);c.lineTo(46,-4);c.fill();for(const w of[-52,58]){c.fillStyle=K;c.beginPath();c.arc(w,26,18,0,TAU);c.fill();c.fillStyle=G;c.beginPath();c.arc(w,26,8,0,TAU);c.fill()}
    const g=c.createLinearGradient(90,0,250,0);g.addColorStop(0,'rgba(255,240,190,.55)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.beginPath();c.moveTo(90,4);c.lineTo(250,-26);c.lineTo(250,40);c.lineTo(90,16);c.fill();c.restore()};
  const adv=b<42?mix(-760,0,1-Math.pow(1-cl(t/1.9),2.2)):Math.pow(cl((b-42.2)/1.8),1.5)*1080,sh=b<42?0:io((b-41.95)/.3)*38;
  for(let r=0;r<4;r++)for(let k=2;k>=0;k--){const j=Math.sin(b*20+r*2+k)*2;van(428-k*200+adv,912+r*150-sh+j,1,A);van(652+k*200-adv,912+r*150+sh-j,-1,B)}
  if(b<42)put(lay(['BATTLEFIELD',{t:'VRP:',w:560,c:A}],900,230,36));else at(b,42,540,500,()=>put(lay(['CLASH OF',{t:'FORMULATIONS…',c:A}],900,250,40)),1.4);tag('CORSICA, 2015',1500)}],
[44,(b,t)=>{ // 12. Captain Kirk, but the stars are @ signs
  bg('#080807');const v=.16+.02*Math.exp(-(b%1)*5);for(const[x,y,z0]of stars){const z=((z0-t*v)%1+1)%1,p=1/(z*2.2+.05),X=540+x*330*p,Y=900+y*560*p;if(X<-90||X>W+90||Y<-90||Y>H+90)continue;const s=cl(15*p,10,150);text('@',X,Y,s,{f:PM,c:z<.3?A:G,a:cl((1-z)*1.5)*.85})}
  const L=lay([{t:'“…Kaptan Kirk',c:A},'edasıyla','otururduk”'],900,520,50);put(L,{st:'#080807',sw:44});tag('HIS WORDS, KULE 38',1500)}],
[48,(b,t)=>{ // 13. forty nodes
  bg(K);if(b<50){put(lay([{t:'40-NODE',c:A},'TESTS'],900,225,38,325));drawNodes(cl(t/1.2),B)}
  else{const q=b-50;path(tour,cl(q/1.5),A,11);drawNodes(1,B);text('HIS TEAM:',540,330,150);at(b,50,540,560,()=>{text('6',250,770,460,{c:A});text('MINUTES',650,770,fit('MINUTES',540),{c:A})},1.6)}tag(b<50?'JOINT RESEARCH, FRONTIER 9':'40-NODE TESTS',1500)}],
[52,(b,t)=>{ // 14. please hold
  bg(K);if(b>=55)return;const f=Math.floor(t*4);c.globalAlpha=.55;path(mess,cl(.45+(f%5)*.12),G,5);c.globalAlpha=1;drawNodes(1,'#5d594f');
  put(lay(['SOLVER, 4 HOURS:',{t:'NOT MATCHED',c:A}],900,240,40));
  c.fillStyle=K;c.beginPath();c.arc(540,1130,170,0,TAU);c.fill();for(let i=0;i<12;i++){c.save();c.translate(540,1130);c.rotate(i/12*TAU);c.globalAlpha=.15+.85*(((i-f*1.5)%12+12)%12)/12;c.fillStyle=B;c.beginPath();c.roundRect(-9,-128,18,54,9);c.fill();c.restore()}
  text(Math.floor(cl(t/2.4)*4)+' H',540,1152,64,{f:PM});tag('40-NODE TESTS',1500)}],
[56,(b,t)=>about(540,900,1+t*.0055,0,()=>{ // 15-16. his classic question
  c.drawImage(paper,-120,-120,W+240,H+240);c.strokeStyle='rgba(40,60,90,.20)';c.lineWidth=3;for(let i=0;i<24;i++){c.beginPath();c.moveTo(0,200+i*76);c.lineTo(W,200+i*76);c.stroke()}plate(92,0,4,H,'rgba(200,50,31,.55)');
  const ink='#12110f';plate(130,392,250,84,ink);text('SORU 1',255,452,54,{f:PM});
  const hp=b<63.1?1:1-io((b-63.1)/.8);text('ÖĞRENCİ',130,282,48,{f:PM,c:ink,al:'left'});c.strokeStyle=ink;c.lineWidth=7;c.strokeRect(400,240,550,50);plate(409,249,532*hp,32,R);
  const L=lay([{t:'İnternet ile',max:215},'World Wide Web (…)'],820,520,52);L.forEach((l,i)=>{if(b>=56+i)text(l.t,130+(i?mix(90,0,outE((b-57)/.3)):0),l.y,l.s,{c:ink,al:'left'})});
  if(b>=60){const M=lay([{t:'arasındaki fark nedir?'}],820,945,40);M.forEach(l=>text(l.t,130+mix(90,0,outE((b-60)/.3)),l.y,l.s,{c:ink,al:'left'}))}if(b>=57.5&&b<62&&(b%1)<.5)text('_',170,1365,110,{f:PM,c:'#1f3f8f',al:'left'});
  c.save();c.translate(540,1330);c.fillStyle='#fffdf6';c.fillRect(-410,-120,820,240);c.strokeStyle=ink;c.lineWidth=8;c.strokeRect(-410,-120,820,240);c.restore();text('CEVAP:',130,1180,48,{f:PM,c:ink,al:'left'});if(b>=62){const w=typed('Aynı şey.',b,62,.03,.055);text(w+(w.length<9?'_':''),170,1365,110,{f:PM,c:'#1f3f8f',al:'left'})}})],
[64,(b,t)=>{ // 17. wrong
  if(b<66){bg('#160503');c.save();c.globalAlpha=.12;for(let i=0;i<12;i++)text('YANLIŞ YANLIŞ YANLIŞ',540+((i%2?1:-1)*t*60),120+i*175,170,{c:R});c.restore();const s=fit('YANLIŞ.',940);at(b,64,540,900,()=>text('YANLIŞ.',540,1130,s,{c:'#ff4a30',sy:1.7,glow:'rgba(255,60,30,.6)',gb:60}),1.6);return}
  const q=b-66;bg('#1a1200');rays(560,760,22,q*.10,A,.30);pic(I.out,640,900,555,972,.86+q*.012);pic(I.cut,640,900,555,972,.86+q*.012);
  plate(70,176,940,150,K);text('PROF. DENİZ AKSEN',100,236,48,{f:PM,al:'left'});c.strokeStyle=B;c.lineWidth=6;c.strokeRect(100,258,880,46);plate(108,266,864*outE(q/.6),30,R);
  const n=Math.round(2417*outE(q/.26));at(b,66,540,1300,()=>{const s=fit('2,417',600);text('CITATIONS',540,1470,128,{st:K,sw:28});text(n.toLocaleString('en-US'),540,1300,s,{c:A,st:K,sw:36})},1.4);tag('GOOGLE SCHOLAR, 24.12.2026',1540)}],
[68,(b,t)=>{ // 18. targets, politely pinned
  bg('#11100e');const r=rnd(18);c.save();c.translate(540,960);c.rotate(-.35);c.scale(1+t*.02,1+t*.02);c.strokeStyle='#2d2a24';for(let i=-14;i<15;i++){c.lineWidth=i%4?5:16;c.beginPath();c.moveTo(-1500,i*120+r()*30);c.lineTo(1500,i*120+r()*30);c.stroke();c.beginPath();c.moveTo(i*130+r()*40,-1500);c.lineTo(i*130+r()*40,1500);c.stroke()}c.restore();
  const pin=(x,y,t0,s)=>{if(b<t0)return;const k=1-outE((b-t0)/.3);c.save();c.translate(x,y-k*500);c.scale(s,s);c.fillStyle=A;c.beginPath();c.arc(0,-62,42,Math.PI*.85,Math.PI*2.15);c.lineTo(0,18);c.fill();c.fillStyle=K;c.beginPath();c.arc(0,-62,17,0,TAU);c.fill();c.restore()};
  pins.forEach(([x,y,g,d,s])=>pin(x,y,69+g+d,s));
  const L=lay([{t:'TARGETS:',c:A,max:330},'RESTAURANTS','CATERERS',{t:'HOTELS',max:330}],900,430,44,330);L.forEach((l,i)=>at(b,68+i,540,l.y,()=>text(l.t,l.x,l.y,l.s,{c:l.c,st:'#11100e',sw:30}),1.5))}],
[72,(b,t)=>{ // 19. the objective
  const bub=(col,top)=>bubbles.forEach(([x,p,s,v])=>{const y=H-((p*H+t*260*v)%(H-top+80));if(y<top+s*.6)return;c.strokeStyle=col;c.lineWidth=5;c.beginPath();c.arc(x+Math.sin(b*3+p*9)*10,y,s*.6,0,TAU);c.stroke()});
  if(b<74){bg(K);const top=mix(1560,1080,io(t/2));c.fillStyle=A;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=20)c.lineTo(x,top+Math.sin(x*.012+b*4)*16+Math.sin(x*.031-b*6)*7);c.lineTo(W,H);c.fill();bub('#8a5a00',top+30);const s=fit('OBJECTIVE:',900);text('OBJECTIVE:',540,800,s)}
  else{bg(A);bub('#d08d00',0);at(b,74,540,900,()=>put(lay(['USED','COOKING',{t:'OIL',max:455}],880,215,38,560),{c:'#12110f'}),1.35);tag('JOINT BIODIESEL RESEARCH, 2014',1500,{bg:'#12110f'})}}],
[76,(b,t)=>{ // 20-21. one dot in 2,521
  const S2=b>=80;bg(K);if(b<82){const k=io((b-77.4)/.9),z=mix(4600,325,k),o=swarm[STAR],cx=540,cy=1105,f=325*k/z,ox=o[0]*(1-f),oy=o[1]*(1-f),a=t*.05,ca=Math.cos(a),sa=Math.sin(a);c.globalAlpha=S2?.45:1;
   swarm.forEach((p,i)=>{if(i===STAR)return;const X=(p[0]-ox)*ca-(p[1]-oy)*sa,Y=(p[0]-ox)*sa+(p[1]-oy)*ca,x=cx+X*z,y=cy+Y*z;if(x<-40||x>W+40||y<-40||y>H+40||(y<(b<78?690:760)&&y>130&&x>40&&x<1040)||(y>1410&&y<1585&&x>70&&x<1010))return;c.fillStyle='#9a9486';c.beginPath();c.arc(x,y,mix(32,2.9,k),0,TAU);c.fill()});c.globalAlpha=1;
   const X=(o[0]-ox)*ca-(o[1]-oy)*sa,Y=(o[0]-ox)*sa+(o[1]-oy)*ca,x=cx+X*z,y=cy+Y*z,pu=1+.35*Math.exp(-(b%1)*4);c.fillStyle=A;c.shadowColor=A;c.shadowBlur=50;c.beginPath();c.arc(x,y,mix(46,13,k)*pu,0,TAU);c.fill();c.shadowBlur=0;c.strokeStyle=A;c.lineWidth=5;c.beginPath();c.arc(x,y,mix(80,32,k)*pu,0,TAU);c.stroke()}
  if(b<78)put(lay(['TEAM HE',{t:'MENTORED',c:A}],900,220,40,330),{st:K,sw:36});
  else if(b<80)at(b,78,540,420,()=>{const L=lay([{t:'2,521',c:A,max:370},{t:'TEAMS',max:175}],900,195,74);put(L.reverse(),{st:K,sw:30})},1.4);
  else if(b<82)at(b,80,540,480,()=>put(lay([{t:'19TH',c:A,max:400},'IN THE WORLD'],840,195,46,620),{st:K,sw:36}),1.6);
  else{const q=b-82;rays(540,560,26,q*.12,A,.28);c.save();pic(I.out,640,700,560,1212,.90);pic(I.cut,640,700,560,1212,.90);c.restore();at(b,82,540,400,()=>{const s=fit('1ST',760);text('1ST',540,528,s,{c:A,st:K,sw:40,sy:365/(s*capA)});text('IN TURKEY',540,692,fit('IN TURKEY',600),{st:K,sw:30})},2)}
  tag(['MENTORED TEAM, GOOGLE ONLINE MARKETING','CHALLENGE 2014, ADWORDS BUSINESS'],1488,{s:33})}],
[84,(b,t)=>{const n=b<86?7:7-cl(Math.floor(((b-86)/2-.02)/.0625)+1,0,7);motive(b,'UNKNOWN'.slice(0,n)+(b>=86&&b<87.1?'_':cur(b)),1+t*.02)}],
[88,(b,t)=>{ // 23. the field is filled in
  about(540,960,1+outE(t/6)*.012,0,()=>{c.drawImage(paper,-120,-120,W+240,H+240);const ink='#12110f';text('MOTIVE:',100,360,92,{f:PM,c:ink,al:'left'});
  const L=lay(['“DEDICATION',{t:'TO HIS',max:300},'STUDENTS”'],880,450,46,330);const k=io((t-.15)/.9);L.forEach((l,i)=>{c.globalCompositeOperation='multiply';plate(l.x-l.w/2-24,l.top-12,(l.w+48)*io((t-.1-i*.3)/.35),l.h+26,A);c.globalCompositeOperation='source-over'});put(L,{c:ink});
  const y=1290,w=900,sw=1545,h=w*92/sw*1.0;c.save();c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=24;plate(70,y-34,940,h+68,'#fffdf8');c.restore();c.imageSmoothingQuality='high';c.drawImage(I.award,262,122,sw,92,90,y,w,h);
  tag('OUTSTANDING TEACHING AWARD CITATION',1500,{bg:null,c:'#5d574a',s:38})})}],
[92,(b,t)=>{ // 24. thank you
  if(b>=95){bg(K);text('SORU 2:',132,960,170,{f:PM,al:'left'});text(cur(b),132,1130,170,{f:PM,al:'left',c:A});return}
  bg('#141311');about(540,960,1+t*.008,0,()=>{card(true);text('TEŞEKKÜRLER,',540,1372,fit('TEŞEKKÜRLER,',740),{c:'#12110f'});text('HOCAM.',540,1522,130,{c:R});
   const w=width('KOÇ, SINCE 2003',34,PM)+30;plate(540-w/2,1128,w,48,'#12110f');text('KOÇ, SINCE 2003',540,1163,34,{f:PM,c:A})})}],
];
// ---------- post: camera hits, colour split, zoom blur, scan lines, grain
const HITS=[[0,.5],[4.6,.5],[6.06,.8],[8,.4],[10,.4],[16,.35],[18,.45],[20,.35],[22,.5],[24,.7],[32,1.8],[33,1],[34,1],[35,1.1],[36,1.2],[37,1.2],[38.04,1],[39,.4],[40,1],[41,.5],[42,1.2],[43,.5],[44,1],[45,.4],[46,.4],[47,.4],[48,1],[49,.5],[50,1.2],[51,.5],[56,.5],[57,.3],[60,.45],[62,.25],[64,1.5],[65,.6],[66,1.6],[68,1],[69,1],[70,1],[71,1],[74,1.7],[75,.6],[76,1],[77,.5],[78,1.2],[79,.5],[80,1.3],[81,.6],[82,2],[83,.6],[88,.5]];
const WHIP=[4,12,40,44,48,68,76];
function fx(b){let z=1,s=0,ca=.0011,bl=0;for(const[t,g]of HITS){const d=b-t;if(d<0||d>2)continue;z+=g*.055*Math.exp(-d*6);s+=g*Math.exp(-d*6.5);ca+=g*.0075*Math.exp(-d*6);bl+=g*.085*Math.exp(-d*10)}
 for(const t of WHIP){const d=t-b;if(d>0&&d<.35){const k=1-d/.35;z+=.22*k*k;bl+=.16*k*k}}
 const n=Math.round(b*15),r=rnd(n*77+5),crt=b>=16&&b<20||b>=28&&b<31||b>=12&&b<16||b>=84&&b<88||b>=95;
 const still=b>=24&&b<28||b>=88;let glitch=0;for(const[t,g]of[[30.2,.6],[32,1],[64,1],[66,.8],[82,1],[36,.6]]){const d=b-t;if(d>=0&&d<.35)glitch=Math.max(glitch,g*(1-d/.35))}
 const flash=b>=32&&b<32.2?[1,.93,.75,.85*(1-(b-32)/.2)]:b>=82&&b<82.2?[1,.7,.1,.7*(1-(b-82)/.2)]:[0,0,0,0];
 const amp=still?s*.4:s;return{z,sx:(r()-.5)*.030*amp,sy:(r()-.5)*.018*amp,rot:(r()-.5)*.016*amp,ca:still?Math.min(ca,.002):ca,bl,crt:crt?1:0,glitch,flash,seed:n}}
const out=document.getElementById('out'),gl=out.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});
const FS=`precision highp float;varying vec2 v;uniform sampler2D t;uniform float z,rot,ca,bl,crt,gli,seed;uniform vec2 sh;uniform vec4 fl;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 s1(vec2 u){vec2 d=(u-.5);vec2 o=d*ca*2.;return vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b);}
void main(){vec2 u=v-.5;if(crt>.5){float r=dot(u,u);u*=1.+r*.045;}
 vec2 a=vec2(u.x*.5625,u.y);float C=cos(rot),S=sin(rot);a=mat2(C,-S,S,C)*a;u=vec2(a.x/.5625,a.y)/z+.5+sh;
 if(gli>.01){float row=floor(v.y*26.);float q=h(vec2(row,seed));if(q>.62)u.x+=(h(vec2(row,seed+3.))-.5)*.16*gli;}
 vec3 col;if(bl>.004){col=vec3(0.);float w=0.;for(int i=0;i<12;i++){float f=(float(i)+h(gl_FragCoord.xy+seed)*.9)/12.;float k=1.-f*.6;col+=s1((u-.5)*(1.-bl*f)+.5)*k;w+=k;}col/=w;}else col=s1(u);
 if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)col*=.0;
 if(crt>.5){col*=.86+.14*sin(gl_FragCoord.y*1.5708);col*=1.06;}
 float lum=dot(col,vec3(.3,.59,.11));float g=h(gl_FragCoord.xy+seed*17.)-.5;col+=g*mix(.07,.045,lum);
 vec2 e=v-.5;col*=1.-dot(e,e)*.55;col=mix(col,fl.rgb,fl.a);gl_FragColor=vec4(col,1.);}`;
const sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
const U=n=>gl.getUniformLocation(pr,n);
function draw(n){const b=n/15+1e-6;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.filter='none';bg(K);
 let s=S[0];for(const x of S)if(b>=x[0])s=x;s[1](b,b-s[0]);
 const f=fx(b);const dark=b>=31&&b<32||b>=55&&b<56;
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,cv);gl.uniform1f(U('z'),f.z);gl.uniform1f(U('rot'),f.rot);gl.uniform1f(U('ca'),f.ca);gl.uniform1f(U('bl'),f.bl);gl.uniform1f(U('crt'),dark?0:f.crt);gl.uniform1f(U('gli'),f.glitch);gl.uniform1f(U('seed'),f.seed%997);gl.uniform2f(U('sh'),f.sx,f.sy);gl.uniform4f(U('fl'),...f.flash);gl.drawArrays(gl.TRIANGLES,0,3)}
window.renderFrame=n=>{draw(n);return out.toDataURL('image/jpeg',.96)};
window.ready=(async()=>{await Promise.all([document.fonts.load('400 100px Anton','AİŞĞı“…'),document.fonts.load('700 100px "IBM Plex Mono"','AİŞĞış')]);
 for(const[k,f]of Object.entries({orig:'portrait.jpg',scene:'scene.jpg',cut:'cut.png',out:'outline.png',half:'halftone.png',cv:'cv-page.png',award:'award.png'}))I[k]=await load(f);
 c.font=font(1000);capA=c.measureText('H').actualBoundingBoxAscent/1000;
 paper=mk(W+240,H+240,(g,w,h)=>{g.fillStyle=B;g.fillRect(0,0,w,h);const r=rnd(3);for(let i=0;i<9000;i++){g.fillStyle=r()>.5?'rgba(120,105,70,.10)':'rgba(255,255,255,.22)';g.fillRect(r()*w,r()*h,1+r()*5,1+r()*2)}for(let i=0;i<14;i++){const x=r()*w,y=r()*h,q=g.createRadialGradient(x,y,0,x,y,420);q.addColorStop(0,'rgba(140,115,60,.07)');q.addColorStop(1,'rgba(140,115,60,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}});
 stampC=mkStamp(['CLASSIFIED?'],'#c8321f');stampN=mkStamp(["NO. IT'S HIS CV."],'#c8321f',true);stampG=mkStamp(['GERÇEK','SINIF LAKABI'],'#c8321f',true);
 const base=mk(W,H,g=>{g.drawImage(I.scene,FR.x,FR.y,1348*FR.s,2112*FR.s)});mos=[54,24].map(q=>mk(W,H,g=>{const s=mk(Math.ceil(W/q),Math.ceil(H/q),(e,w,h)=>{e.imageSmoothingQuality='high';e.drawImage(base,0,0,w,h)});g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width*q,s.height*q)}));
 if(!navigator.webdriver){let t0=performance.now();const loop=()=>{draw(Math.floor((performance.now()-t0)/1000*30)%1440);requestAnimationFrame(loop)};loop()}return capA})();
