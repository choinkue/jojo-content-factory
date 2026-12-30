"""Builds reel.html. usage: gen_html.py FONT_DIR OUT.html"""
import json, sys, pathlib
fd, out = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2])
tl = (pathlib.Path(__file__).with_name('timeline.json')).read_text()
# 노션 페이지 「추가취득 · 대상 확인 & 종목 정리」의 제목·소제목·본문 원문 (2026-12-23 편집본)
N = [
 (2,"⚠️ 추가취득 시 가장 많이 놓치는 실수",["접수 안내를 다 읽고도 실제로 가장 많이 걸리는 곳은 이 네 군데입니다."]),
 (3,"① 접수 시기 착각 — 3월이 아니라 5월입니다",["추가취득은 필기시험이 면제되므로 3월 필기 원서접수 기간에는 ‘추가취득’ 접수 메뉴 자체가 열리지 않습니다.","신청은 5월 실기·구술 접수 기간에만 받습니다."]),
 (3,"② 연간 1종목 · 접수 후 종목 변경 불가",["같은 자격등급에서는 1년에 딱 1종목만 취득할 수 있습니다. 동·하계 중복 응시도 안 됩니다."]),
 (3,"③ 자격 등급 착각 — 유소년·노인·전문은 45,000원 추가취득이 아닙니다",["45,000원 추가취득은 같은 2급 생활스포츠지도사끼리만 통하는 길입니다."]),
 (3,"④ 최초 자격증 발급 신청 누락 — 접수 마감일에 자격자가 아니게 됩니다",["과거에 필기·실기·연수를 모두 마쳤어도 ‘최초 자격증 발급 신청’을 눌러두지 않았다면 추가취득 접수 자체가 막힙니다."]),
 (2,"1. 추가취득, 내가 대상인가요?",["2급 생활스포츠지도사 자격을 가지고 있고, 내가 가진 종목이 아닌 다른 종목으로 한 번 더 취득하려는 사람이라면 추가취득 대상입니다."]),
 (2,"2. 내 자격증 확인 방법 (3분이면 끝)",["체육지도자 자격검정·연수 누리집에 접속해 오른쪽 위 로그인을 누릅니다.","‘자격증발급·진위확인’ → ‘자격증 취득현황’을 엽니다."]),
 (2,"3. 자격증 재발급·구 3급 전환 기준",["자격증이 손에 없어도 자격이 사라진 것은 아닙니다. 공단 누리집에서 다시 출력할 수 있습니다."]),
 (2,"4. 2027년 2급 생활스포츠지도사 종목 66개",["검도, 게이트볼, 골프, 국학기공, 궁도, 농구, 당구, 댄스스포츠, 등산, 라켓볼, 럭비, 레슬링, 배구, 배드민턴, 보디빌딩, 복싱, 볼링"]),
]
notion = ''.join(f'<h{l}>{h}</h{l}>' + ''.join(f'<p class="blur">{p}</p>' for p in ps) for l,h,ps in N)
face = ''.join(f"@font-face{{font-family:P;font-weight:{w};src:url('file://{fd}/Pretendard-{n}.otf')}}" for w,n in ((500,'Medium'),(700,'Bold'),(900,'Black')))
css = face + """
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#F7F6F2;color:#111318;font-family:P,'Noto Color Emoji';word-break:keep-all;letter-spacing:-.03em}
.s{position:absolute;inset:0;display:none}
.a{position:absolute;left:80px;right:80px}
.k{font-weight:700;font-size:40px;color:#1D6BFF;letter-spacing:-.01em}
.h{font-weight:900;line-height:1.1}
.b{color:#1D6BFF}
.tag{display:inline-block;background:#111318;color:#F7F6F2;font-weight:700;font-size:40px;padding:14px 28px}
.stamp{position:absolute;border:12px solid #E53935;color:#E53935;font-weight:900;padding:14px 40px;transform:rotate(-9deg);background:rgba(247,246,242,.94);white-space:nowrap;line-height:1.15}
.strike{position:relative;display:inline-block}
.strike i{position:absolute;left:-14px;right:-14px;top:52%;height:22px;background:#E53935;transform:rotate(-4deg)}
.rule{position:absolute;left:80px;right:80px;height:4px;background:#111318}
.card{background:#fff;border-top:10px solid #111318;padding:40px 44px}
.med{font-weight:500;font-size:38px;line-height:1.45;color:#44474F}
.col{position:absolute;top:520px;width:450px}
.col h4{font-weight:900;font-size:52px;padding:30px 0;text-align:center;border-top:10px solid #111318}
.it{height:170px;margin-top:20px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:62px;position:relative}
.it small{font-weight:700;font-size:32px;color:#6B6E76}
.r h4{border-color:#1D6BFF;color:#1D6BFF}
.r .on{background:#1D6BFF;color:#fff}.r .on small{color:#fff}
#foot{position:absolute;left:56px;right:56px;top:1580px;display:flex;justify-content:space-between;align-items:center;z-index:5}
#foot span{font-weight:700;font-size:30px;color:#44474F}
#foot b{font-weight:900;font-size:40px;color:#1D6BFF}
#mast{position:absolute;left:80px;right:80px;top:120px;display:flex;justify-content:space-between;border-bottom:4px solid #111318;padding-bottom:18px;font-weight:900;font-size:32px;z-index:5}
#flash{position:absolute;inset:0;background:#fff;opacity:0;z-index:9}
#win{position:absolute;left:60px;right:60px;top:430px;height:1110px;background:#fff;overflow:hidden;border:3px solid #DDDCD6}
#roll{padding:44px 48px}
#roll h1{font-weight:900;font-size:52px;line-height:1.25;margin-bottom:26px}
#roll h2{font-weight:900;font-size:44px;line-height:1.3;margin:40px 0 18px;border-bottom:3px solid #E6E5E0;padding-bottom:12px}
#roll h3{font-weight:700;font-size:37px;line-height:1.35;margin:30px 0 14px}
.blur{filter:blur(11px);font-weight:500;font-size:34px;line-height:1.55;color:#2B2D33;margin:10px 0}
"""
body = """
<div id="mast"><span>SPO.MASTER</span><span>생체 2급 · 추가취득</span></div>

<section class="s" id="hook">
 <div class="a" style="top:270px"><span class="tag">2급 생활스포츠지도사 보유자라면</span></div>
 <div class="a h" style="top:400px;font-size:146px">또 <span class="strike">필기<i></i></span><br>본다고요?</div>
 <div class="rule" style="top:790px"></div>
 <div class="a h b" id="waste" style="top:840px;font-size:232px;white-space:nowrap">시간 낭비</div>
 <div class="stamp" id="st" style="left:250px;top:1170px;font-size:128px">필기 면제</div>
 <div class="a h" id="sub" style="top:1440px;font-size:62px;text-align:center">필기 책, <span style="color:#E53935">지금 덮으세요</span></div>
</section>

<section class="s" id="first">
 <div class="a k" style="top:360px">1번째 취득이라면</div>
 <div class="a h" style="top:450px;font-size:110px">필기부터<br>시작</div>
 <div class="a card pop" style="top:820px;text-align:center;padding:70px 20px">
   <div class="h" style="font-size:150px">7과목 <span class="med">중</span></div>
   <div class="h b" style="font-size:240px">5과목</div>
   <div class="med">2급 생활스포츠지도사 일반과정 필기</div></div>
</section>

<section class="s" id="split">
 <div class="a h" style="top:300px;font-size:92px">2번째는 <span class="b">다릅니다</span></div>
 <div class="col" style="left:70px"><h4>1번째 취득</h4>
  <div class="it">필기</div><div class="it">실기</div><div class="it">구술</div><div class="it">연수<small>90시간</small></div></div>
 <div class="col r" style="left:560px"><h4>2번째 추가취득</h4>
  <div class="it" style="color:#9A9CA3;padding-right:170px"><span class="strike">필기<i></i></span><div class="stamp" id="st2" style="font-size:52px;right:30px;top:36px">면제</div></div>
  <div class="it on">실기</div><div class="it on">구술</div><div class="it on">윤리교육<small>연수 대신 3시간</small></div></div>
</section>

<section class="s" id="dates">
 <div class="a k" style="top:290px">2026 공단 시행계획 공고</div>
 <div class="a h" style="top:370px;font-size:86px">처음 따는 사람<br>접수 날짜</div>
 <div class="a card d1" style="top:640px"><div class="k">필기 추가접수</div><div class="h" style="font-size:150px">4월 2일</div></div>
 <div class="a card d2" style="top:970px;border-color:#1D6BFF"><div class="k">연수 정기접수</div><div class="h" style="font-size:130px;white-space:nowrap">7월 21~23일</div>
   <div class="h" style="font-size:52px;margin-top:22px">7월 27~28일 <span class="b">추가접수</span></div></div>
 <div class="a med d2" style="top:1430px;font-size:30px">추가접수는 정기접수 후 남은 좌석(미납자) 대상</div>
</section>

<section class="s" id="may">
 <div class="a k" style="top:420px">2번째 추가취득이라면</div>
 <div class="a h" style="top:510px;font-size:104px">접수는<br>실기·구술</div>
 <div class="a pop" style="top:830px;background:#1D6BFF;color:#fff;padding:50px 30px;text-align:center">
   <div class="h" style="font-size:190px">5월</div><div class="h" style="font-size:150px">18~21일</div>
   <div style="font-weight:700;font-size:40px;margin-top:20px">2026년 하계·빙상 기준</div></div>
 <div class="a h" style="top:1460px;font-size:52px;text-align:center">3월 필기 접수 때가 <span style="color:#E53935">아닙니다</span></div>
</section>

<section class="s" id="combo">
 <div class="a k" style="top:310px">보유 종목과 다른 종목으로</div>
 <div class="a h" style="top:390px;font-size:96px">추가취득<br>조합 예시 <span class="b">2개</span></div>
 <div class="a card d1" style="top:690px"><div class="med">예시 1</div><div class="h" style="font-size:84px">보디빌딩 <span class="b">→ 축구</span></div></div>
 <div class="a card d2" style="top:980px"><div class="med">예시 2</div><div class="h" style="font-size:84px">보디빌딩 <span class="b">→ 배드민턴</span></div></div>
 <div class="a h d2" style="top:1340px;font-size:62px;text-align:center">같은 해에는 <span style="color:#E53935">1종목만</span></div>
</section>

<section class="s" id="notion">
 <div class="a h" style="top:250px;font-size:74px">놓치기 쉬운 실수까지<br><span class="b">[추가] 노션 목차</span></div>
 <div id="win"><div id="roll"><h1>🔄 2027 생체 2급 추가취득 · 대상 확인 &amp; 종목 정리</h1>__NOTION__</div></div>
</section>

<section class="s" id="cta">
 <div class="a h" style="top:420px;font-size:104px;text-align:center">추가취득 정리본<br>받으려면</div>
 <div class="a pop" style="top:770px;background:#1D6BFF;color:#fff;text-align:center;padding:80px 20px">
   <div style="font-weight:700;font-size:64px">댓글에</div><div class="h" style="font-size:270px;white-space:nowrap">‘추가’</div></div>
 <div class="a h b" style="top:1370px;font-size:100px;text-align:center">@spo.master</div>
</section>

<div id="foot"><span>2026 공단 기준 · 2027 시행계획 미공고</span><b>@spo.master</b></div>
<div id="flash"></div>
"""
js = """
const TL=__TL__.scenes;
const cl=x=>Math.max(0,Math.min(1,x)), eo=x=>1-Math.pow(1-cl(x),3), io=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
function pop(e,u){e.style.opacity=cl(u/.18);e.style.transform=`translateY(${(1-eo(u/.3))*50}px)`}
window.seek=t=>{
 let st=0,i=0; while(i<TL.length-1 && t>=st+TL[i][1]-1e-6){st+=TL[i][1];i++}
 const [id,dur]=TL[i], u=t-st;
 document.querySelectorAll('.s').forEach(s=>s.style.display=s.id===id?'block':'none');
 const S=document.getElementById(id);
 document.getElementById('flash').style.opacity= i>0 ? Math.max(0,1-u/.14)*.95 : 0;
 if(id==='hook'){
  // 0.0초는 정지 완성 화면(페이드인 없음). 2.6초에 스탬프가 한 번 더 찍힘
  const hit=u>=2.6? Math.max(0,1-(u-2.6)/.25):0;
  st_.style.transform=`rotate(-9deg) scale(${1+hit*.35})`;
  sub.style.visibility=u>=2.6?'visible':'hidden';
  waste.style.transform=`translateX(${hit*Math.sin(u*90)*14}px)`;
 }
 S.querySelectorAll('.pop').forEach(e=>pop(e,u-.08));
 S.querySelectorAll('.d1').forEach(e=>pop(e,u-.1));
 S.querySelectorAll('.d2').forEach(e=>pop(e,u-(id==='dates'?1.9:1.3)));
 if(id==='split'){const k=eo((u-.9)/.22);st2.style.opacity=cl((u-.9)/.08);st2.style.transform=`rotate(-9deg) scale(${2-k})`;
  S.querySelectorAll('.r .on').forEach((e,n)=>pop(e,u-1.3-n*.2));}
 if(id==='notion'){const max=roll.scrollHeight-win.clientHeight; roll.style.transform=`translateY(${-max*io((u-.45)/(dur-.75))}px)`}
};
const st_=document.getElementById('st');
""".replace('__TL__', tl)
out.write_text(f'<!doctype html><html lang="ko"><meta charset="utf-8"><style>{css}</style><body>{body.replace("__NOTION__",notion)}<script>{js}</script></body></html>')
