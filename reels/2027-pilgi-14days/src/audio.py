"""VO(Supertonic M1) + 자체 합성 BGM(덕킹 -14 dB) + 팝/휘시 SFX. usage: audio.py <vo_dir> <out.wav>"""
import sys,json,numpy as np,soundfile as sf
SR=48000; tl=json.load(open('timeline.json')); N=int(SR*tl['duration'])
rng=np.random.default_rng(7)
def t(n): return np.arange(n)/SR
def add(buf,x,at,g=1.0):
    i=int(at*SR); n=min(len(x),len(buf)-i)
    if n>0: buf[i:i+n]+=x[:n]*g
def lp(x,a):
    y=np.empty_like(x); s=0.0
    for i,v in enumerate(x): s+=a*(v-s); y[i]=s
    return y
# BGM: 100 BPM
bgm=np.zeros(N); beat=0.6
chords=[[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,293.7]]
for b in range(int(tl['duration']/(beat*4))+1):
    ch=chords[b%4]; n=int(beat*4*SR); x=t(n); env=np.minimum(1,x/.15)*np.minimum(1,(beat*4-x)/.2)
    add(bgm,sum(np.sin(2*np.pi*f*x)+.25*np.sin(4*np.pi*f*x) for f in ch)*env,b*beat*4,.045)
    add(bgm,np.sin(2*np.pi*ch[0]/2*x)*env,b*beat*4,.09)
    for k in range(8):
        f=ch[[0,1,2,1,0,2,1,2][k]]*2; y=t(int(.25*SR)); add(bgm,np.sin(2*np.pi*f*y)*np.exp(-y*16),b*beat*4+k*beat/2,.07)
        h=rng.standard_normal(int(.05*SR)); h=np.diff(h,prepend=0)*np.exp(-t(len(h))*90); add(bgm,h,b*beat*4+k*beat/2,.018)
    for k in range(4):
        y=t(int(.22*SR)); add(bgm,np.sin(2*np.pi*(48*y+(90/28)*(1-np.exp(-y*28))))*np.exp(-y*17),b*beat*4+k*beat,.22)
# VO
vo=np.zeros(N); active=np.zeros(N); spans=[]
for key,at in tl['vo']:
    x,sr=sf.read(f'{sys.argv[1]}/{key}.wav')
    x=np.interp(np.arange(int(len(x)*SR/sr))*sr/SR,np.arange(len(x)),x)
    x*=0.11/np.sqrt(np.mean(x[np.abs(x)>.01]**2))
    add(vo,x,at); spans.append((key,at,round(at+len(x)/SR,2)))
    active[max(0,int((at-.08)*SR)):int(at*SR)+len(x)]=1
active[int(spans[-1][2]*SR)-1:]=1  # 마지막 멘트 뒤에도 BGM을 낮게 유지
# ducking: -14 dB while voice (짧은 문장 간격은 유지)
for i in range(len(spans)-1):
    e,s=spans[i][2],spans[i+1][1]
    if 0<s-e<.45: active[int(e*SR)-1:int(s*SR)]=1
k=int(.08*SR); c=np.cumsum(np.concatenate([np.full(k//2,active[0]),active,np.full(k-k//2,active[-1])])); env=(c[k:]-c[:-k])/k
gain=10**(-14*env/20); ducked=bgm*gain
fade=np.minimum(1,np.minimum(t(N)/.05,(tl['duration']-t(N))/1.2))
# SFX
sfx=np.zeros(N)
for cut in tl['cuts'][1:]:
    n=int(.34*SR); x=rng.standard_normal(n); w=np.sin(np.pi*np.arange(n)/n)**2.5
    y=lp(x,.25)-lp(x,.02); add(sfx,y*w,cut-.17,.16)
pops=[.0,.2,.47,.74,1.5,3.12,3.7,4.85,5.15,8.85,9.15,11.3,11.65,12.0,15.1,17.95,18.3,18.65,19.85,20.35,22.5,23.0,23.35,24.7,25.1,27.55]
for p in pops:
    y=t(int(.09*SR)); f=900*np.exp(-y*22)+260; add(sfx,np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-y*40),p+.02,.12)
mix=vo+ducked*fade*.9+sfx
sf.write(sys.argv[2],np.stack([mix,mix],1),SR,subtype='FLOAT')
# QA 로그: 덕킹 전/후 BGM 비
m=env>.999; o=env<.001
json.dump({"vo_spans":spans,"duck_db":float(20*np.log10(np.sqrt(np.mean(ducked[m]**2))/np.sqrt(np.mean(bgm[m]**2))))},open(sys.argv[2]+'.json','w'))
print(spans, json.load(open(sys.argv[2]+'.json'))['duck_db'])
