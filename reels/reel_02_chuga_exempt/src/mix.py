"""Voice + original synth BGM (ducked -6 dB) + SFX -> -14 LUFS master. usage: mix.py AUDIO_DIR OUT.wav"""
import json, sys, pathlib, subprocess, re, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
ad, out = pathlib.Path(sys.argv[1]), sys.argv[2]
tl = json.load(open(pathlib.Path(__file__).with_name('timeline.json')))
SR = 48000; rng = np.random.default_rng(2)
starts = np.cumsum([0]+[d for _, d in tl['scenes']]); N = int(round(starts[-1]*SR))
def add(buf, x, at):
    i = int(at*SR); x = x[:max(0, len(buf)-i)]; buf[i:i+len(x)] += x
t = lambda d: np.arange(int(d*SR))/SR
voice = np.zeros(N); active = np.zeros(N)
for (sid, d), st in zip(tl['scenes'], starts):
    x = sf.read(ad/f'{sid}.wav')[0]; off = 0.0 if sid == 'hook' else 0.08
    assert off+len(x)/SR <= d, (sid, len(x)/SR, d)
    add(voice, x, st+off); active[int((st+off)*SR):int((st+off)*SR)+len(x)] = 1
# BGM: 112 BPM, Am-F-C-G
bgm = np.zeros(N); beat = 60/112
chords = [(220,261.63,329.63),(174.61,220,261.63),(261.63,329.63,392),(196,246.94,293.66)]
for b in range(int(N/SR/beat)+1):
    ch = chords[(b//4) % 4]
    k = t(.22); add(bgm, .9*np.sin(2*np.pi*(50*k+40*(1-np.exp(-k*30))/30))*np.exp(-k*18), b*beat)
    h = t(.05); add(bgm, .12*sosfilt(butter(2,7000,'hp',fs=SR,output='sos'), rng.standard_normal(len(h)))*np.exp(-h*90), (b+.5)*beat)
    for j in range(2):
        p = t(beat/2); f = ch[(2*b+j) % 3]*2
        add(bgm, .22*(np.sin(2*np.pi*f*p)+.3*np.sin(4*np.pi*f*p))*np.exp(-p*11)*np.minimum(1,p*200), (b+j/2)*beat)
    q = t(beat); add(bgm, .25*np.sin(2*np.pi*ch[0]/2*q)*np.minimum(1,q*40)*np.minimum(1,(beat-q)*20), b*beat)
vr = np.sqrt(np.mean(voice[active > 0]**2)); bgm *= vr*10**(-15/20)/np.sqrt(np.mean(bgm**2))
w = int(.12*SR); env = np.convolve(active, np.ones(w)/w, 'same')
bgm *= 10**(-6*env/20)
bgm[-int(.4*SR):] *= np.linspace(1, 0, int(.4*SR))
# SFX: whoosh on every cut, stamp thud on hits
sfx = np.zeros(N)
def whoosh():
    p = t(.22); n = sosfilt(butter(2,[900,6000],'bp',fs=SR,output='sos'), rng.standard_normal(len(p)))
    return .16*n*np.sin(np.pi*p/.22)**3
def thud():
    p = t(.25); return .45*np.sin(2*np.pi*90*p)*np.exp(-p*22)+.12*rng.standard_normal(len(p))*np.exp(-p*80)
for st in starts[1:-1]: add(sfx, whoosh(), st-.08)
split = starts[2]
for at in (0.0, 2.6, split+.95): add(sfx, thud(), at)
mix = voice+bgm+sfx
mix = np.tanh(mix*1.05)/1.05
pre = out+'.pre.wav'; sf.write(pre, np.stack([mix, mix], 1), SR, subtype='FLOAT')
ln = 'loudnorm=I=-14:TP=-1.9:LRA=11'
r = subprocess.run(['ffmpeg','-hide_banner','-i',pre,'-af',ln+':print_format=json','-f','null','-'], capture_output=True, text=True).stderr
m = json.loads(r[r.rindex('{'):r.rindex('}')+1])
ln += f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true:print_format=summary"
r = subprocess.run(['ffmpeg','-y','-hide_banner','-i',pre,'-af',ln,'-ar','48000',out], capture_output=True, text=True).stderr
print(r[-500:]); pathlib.Path(pre).unlink()
