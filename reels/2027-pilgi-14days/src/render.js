const {chromium}=require('playwright'),{spawn}=require('child_process'),path=require('path');
const tl=require('./timeline.json');
(async()=>{
  const b=await chromium.launch(),pg=await b.newPage({viewport:{width:1080,height:1920}});
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>m.type()=='error'&&errs.push(m.text()));
  await pg.goto('file://'+path.join(__dirname,'reel.html'));await pg.evaluate(()=>document.fonts.ready);
  const stills=process.argv[2]=='stills';
  if(stills){const ts=process.argv.slice(4).map(Number);for(const t of ts){await pg.evaluate(t=>seek(t),t);await pg.screenshot({path:`${process.argv[3]}/s_${t.toFixed(2)}.png`})}}
  else{
    const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(tl.fps),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p','-c:v','libx264','-preset','slow','-crf','18','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',process.argv[2]],{stdio:['pipe','inherit','inherit']});
    const n=Math.round(tl.duration*tl.fps);
    for(let i=0;i<n;i++){await pg.evaluate(t=>seek(t),i/tl.fps);const buf=await pg.screenshot({type:'png'});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
    ff.stdin.end();await new Promise(r=>ff.on('close',r));
  }
  console.log('errors',errs);await b.close();
})();
