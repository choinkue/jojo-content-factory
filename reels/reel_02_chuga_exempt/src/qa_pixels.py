import sys, json, subprocess, numpy as np
from PIL import Image
q=sys.argv[1]; mp4=sys.argv[2]
ts='0 2.8 4 7 11.3 13 15.5 17.8 20 22 24 25.5 28 29.366'.split()
s=Image.new('RGB',(7*360+48,2*640+8),'#222')
for i,t in enumerate(ts): s.paste(Image.open(f'{q}/f_{t}.png').convert('RGB').resize((360,640),Image.LANCZOS),((i%7)*368,(i//7)*648))
s.save('contactsheet.png')
raw=subprocess.run(['ffmpeg','-loglevel','error','-i',mp4,'-vf','scale=270:480','-pix_fmt','rgb24','-f','rawvideo','-'],capture_output=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,480,270,3).astype(np.int16)
r,g,b=F[...,0],F[...,1],F[...,2]
red=((r>190)&(g<90)&(b<90)).mean((1,2)); blue=((b>210)&(r<80)).mean((1,2)); luma=F.mean((1,2,3))
print('frames',len(F))
print('f0 vs f30 mean diff',round(float(np.abs(F[0]-F[30]).mean()),3),'| f0 red%',round(float(red[0])*100,2),'blue%',round(float(blue[0])*100,2),'luma',round(float(luma[0]),1))
print('flash frames(s)',[round(i/30,2) for i in range(1,len(F)) if luma[i]-luma[i-1]>6 and luma[i]>240])
print('min luma',round(float(luma.min()),1))
edge=np.concatenate([F[:,0],F[:,-1],F[:,:,0],F[:,:,-1]],1).mean(2); print('darkest edge mean',round(float(edge.mean(1).min()),1))
bg=np.array([247,246,242]); low=np.abs(F[:,int(1660/4):]-bg).max(-1); print('content below y=1660: max pixel fraction',round(float((low>25).mean((1,2)).max()),4))
def sharp(a): return float((np.diff(a,axis=0)**2).mean()+(np.diff(a,axis=1)**2).mean())
im=np.array(Image.open(f'{q}/f_22.png').convert('L'),float)[440:1530,110:970]
rows=[sharp(im[i:i+24]) for i in range(0,len(im)-24,24)]
print('notion band sharpness (sharp/blur):',' '.join(str(int(v)) for v in rows))
print('bg pixel f0',Image.open(f'{q}/f_0.png').convert('RGB').getpixel((10,1000)))
