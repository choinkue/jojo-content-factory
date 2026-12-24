// usage: node render.mjs reel.html out.mp4|--stills dir t1,t2,...
import {createRequire} from 'module'; import {spawn} from 'child_process'; import fs from 'fs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright');
const [,,html,mode,dir,times]=process.argv;
const tl=JSON.parse(fs.readFileSync(new URL('./timeline.json',import.meta.url)));
const b=await chromium.launch({args:['--allow-file-access-from-files']}); const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+fs.realpathSync(html)); await p.evaluate(async()=>{await Promise.all([500,700,900].map(w=>document.fonts.load(w+' 40px P','가')));await document.fonts.ready});
const fonts=await p.evaluate(()=>[...document.fonts].map(f=>f.weight+':'+f.status)); console.log('fonts',fonts.join(' '));
if(mode==='--stills'){for(const t of times.split(',')){await p.evaluate(t=>seek(t),+t);await p.screenshot({path:`${dir}/t${t}.png`})}}
else{const n=Math.round(tl.scenes.reduce((a,s)=>a+s[1],0)*tl.fps);
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(tl.fps),'-i','-','-vf','scale=in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p','-c:v','libx264','-profile:v','high','-preset','slow','-crf','18','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',mode],{stdio:['pipe','inherit','inherit']});
 for(let f=0;f<n;f++){await p.evaluate(t=>seek(t),f/tl.fps); const buf=await p.screenshot({type:'png'}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end(); await new Promise(r=>ff.on('close',r)); console.log('frames',n)}
await b.close();
