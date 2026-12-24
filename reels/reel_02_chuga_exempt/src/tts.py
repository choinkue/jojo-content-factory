"""supertonic-3 M1, 3 takes per line, ASR-scored; then polish. usage: tts.py OUTDIR"""
import json, sys, re, difflib, pathlib, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from supertonic import TTS
from faster_whisper import WhisperModel
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
lines = json.load(open(pathlib.Path(__file__).with_name('script.json')))
only = sys.argv[2:]
tts = TTS(model="supertonic-3", auto_download=True)
style = tts.get_voice_style("M1")
asr = WhisperModel("medium", device="cpu", compute_type="int8", cpu_threads=4)
norm = lambda s: re.sub(r'[^가-힣0-9]', '', s)
def trim(x, sr):
    n = int(sr*.01); e = np.array([np.sqrt(np.mean(x[i:i+n]**2)) for i in range(0, len(x)-n, n)])
    on = np.where(e > 0.006)[0]
    return x[max(0, on[0]*n-int(.03*sr)): (on[-1]+1)*n+int(.08*sr)]
def polish(x, sr):
    x = sosfilt(butter(2, 70, 'hp', fs=sr, output='sos'), x)
    env = 0; y = np.empty_like(x); a = np.exp(-1/(sr*.001)); r = np.exp(-1/(sr*.08)); th = 10**(-18/20)
    for i, v in enumerate(x):
        m = abs(v); c = a if m > env else r; env = c*env+(1-c)*m
        y[i] = v*((env/th)**(1/3-1) if env > th else 1)
    n = int(sr*.02); rms = np.array([np.sqrt(np.mean(y[i:i+n]**2)) for i in range(0, len(y)-n, n)])
    speech = np.sqrt(np.mean(rms[rms > rms.max()*.1]**2))
    y *= 10**(-13/20)/speech
    lim = 10**(-1.6/20); return np.where(np.abs(y) > lim*.8, np.sign(y)*(lim*.8+lim*.2*np.tanh((np.abs(y)-lim*.8)/(lim*.2))), y)
rep = {}
if (out/'tts_report.json').exists(): rep = json.load(open(out/'tts_report.json'))
for l in lines:
    if only and l['id'] not in only: continue
    takes = []
    for k in range(3):
        np.random.seed(100*k+7)
        wav, _ = tts.synthesize(l['tts'], voice_style=style, lang="ko", speed=l['speed'], total_steps=16)
        x = trim(np.asarray(wav).squeeze().astype(np.float64), tts.sample_rate)
        x = polish(x, tts.sample_rate)
        x48 = resample_poly(x, 48000, tts.sample_rate)
        p = out/f"{l['id']}_t{k}.wav"; sf.write(p, x48, 48000)
        heard = ''.join(s.text for s in asr.transcribe(resample_poly(x48, 1, 3).astype(np.float32), language='ko', beam_size=5, condition_on_previous_text=False)[0]).strip()
        score = difflib.SequenceMatcher(None, norm(l['tts']), norm(heard)).ratio()
        takes.append(dict(take=k, dur=round(len(x48)/48000, 2), score=round(score, 3), heard=heard))
        print(l['id'], takes[-1], flush=True)
    best = max(takes, key=lambda t: (t['score'], -t['dur']))
    sf.write(out/f"{l['id']}.wav", sf.read(out/f"{l['id']}_t{best['take']}.wav")[0], 48000)
    rep[l['id']] = dict(text=l['tts'], best=best, takes=takes)
    json.dump(rep, open(out/'tts_report.json', 'w'), ensure_ascii=False, indent=1)
print('total', sum(rep[l['id']]['best']['dur'] for l in lines if l['id'] in rep))
