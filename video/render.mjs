// node render.mjs            renders the whole video to out/motive-unknown.mp4
// node render.mjs --still 495,540-599   (re)renders only those frames into frames/
// node render.mjs --encode   joins existing frames and sound without rendering
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {createRequire} from 'node:module';
const {chromium}=createRequire('/')('playwright');
const root=import.meta.dirname,TOTAL=1440,mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff'};
const srv=http.createServer((q,r)=>{const p=path.join(root,path.normalize(decodeURIComponent(q.url.split('?')[0])));if(!p.startsWith(root)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${srv.address().port}/index.html`;
const still=process.argv.indexOf('--still')>0?process.argv[process.argv.indexOf('--still')+1].split(',').flatMap(r=>{const[a,z=a]=r.split('-').map(Number);return Array.from({length:z-a+1},(_,i)=>a+i)}):null;
fs.mkdirSync('frames',{recursive:true});fs.mkdirSync('out',{recursive:true});
const list=process.argv.includes('--encode')?[]:still||Array.from({length:TOTAL},(_,i)=>i),N=4;let next=0,done=0;const t0=Date.now();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
await Promise.all(Array.from({length:N},async()=>{const pg=await browser.newPage();pg.on('pageerror',e=>{console.error('PAGE',e.message);process.exit(1)});await pg.goto(url);await pg.evaluate(()=>window.ready);
 while(next<list.length){const n=list[next++];const d=await pg.evaluate(n=>window.renderFrame(n),n);fs.writeFileSync(`frames/${String(n).padStart(5,'0')}.jpg`,Buffer.from(d.slice(23),'base64'));if(++done%120===0)console.log(done,((Date.now()-t0)/done).toFixed(0)+' ms/frame')}}));
await browser.close();srv.close();
// Encode picture and sound side by side, then join them. The limiter and AAC flags keep the encoded peaks from clipping.
const ff=(...a)=>new Promise((r,j)=>spawn('ffmpeg',['-y','-loglevel','error',...a],{stdio:'inherit'}).on('exit',c=>c?j(new Error('ffmpeg '+c)):r()));
if(!still){await Promise.all([
 ff('-framerate','30','-i','frames/%05d.jpg','-c:v','libx264','-preset','fast','-crf','22','-maxrate','12M','-bufsize','24M','-pix_fmt','yuv420p','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','out/v.mp4'),
 ff('-i','out/track.wav','-af','aresample=192000,volume=-1.5dB,alimiter=limit=0.72:attack=2:release=60:level=disabled,aresample=48000','-c:a','aac','-b:a','256k','-aac_pns','0','-aac_tns','0','out/a.m4a')]);
 await ff('-i','out/v.mp4','-i','out/a.m4a','-c','copy','-t','48','-movflags','+faststart','out/motive-unknown.mp4');fs.rmSync('out/v.mp4');fs.rmSync('out/a.m4a');console.log('done',((Date.now()-t0)/1000).toFixed(0)+'s')}
