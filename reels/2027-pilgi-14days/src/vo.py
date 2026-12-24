"""Supertonic M1 나레이션 생성. usage: vo.py <out_dir>   (pip install supertonic soundfile)
huggingface xet 호스트가 막힌 환경에서는 HF_HUB_DISABLE_XET=1 을 붙여 실행."""
import sys,os,numpy as np,soundfile as sf
from supertonic import TTS
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
tts=TTS(model="supertonic-3"); st=tts.get_voice_style("M1")
lines=[
 ("hook","7과목 다 공부하면, 100% 시간 낭비입니다."),
 ("five","2급 생활 필기는, 일곱 과목 중 다섯 과목만 봅니다."),
 ("compare","난이도와 범위를 보면, 답이 보입니다."),
 ("drop","비전공이라면, 운동역학과 생리학을 버리세요."),
 ("except","단, 유소년, 노인, 장애인은 필수과목이 있습니다."),
 ("plan","남은 다섯 과목, 14일 역산."),
 ("d1","1일부터 10일은, 개념 압축."),
 ("d2","11일, 12일은 기출 반복."),
 ("d3","13일, 14일은 예상 모의와 오답."),
 ("cta","댓글에 필기를 남기면, 무료 요약표와 30문항 웹앱 링크를, 디엠으로 보내드립니다."),
]
for k,t in lines:
    w,d=tts.synthesize(t,st,total_steps=16,speed=1.2,lang="ko")
    w=np.ravel(w)[:int(float(np.ravel(d)[0])*tts.sample_rate)]
    idx=np.where(np.abs(w)>0.008)[0]; w=w[max(0,idx[0]-600):idx[-1]+2000]
    sf.write(f"{out}/{k}.wav",w,tts.sample_rate)
