const {chromium}=require('playwright'),path=require('path');
(async()=>{const b=await chromium.launch(),pg=await b.newPage({viewport:{width:1080,height:1920}});
await pg.goto('file://'+path.join(__dirname,'stills.html'));await pg.evaluate(()=>document.fonts.ready);
await (await pg.$('#cover')).screenshot({path:'../cover_1080x1920.png'});
await (await pg.$('#sum')).screenshot({path:'../summary_card.png'});await b.close()})();
