"""완성 mp4에서 프레임을 뽑아 콘택트시트 생성 (run from the reel folder)"""
import subprocess,tempfile,os
from PIL import Image,ImageDraw,ImageFont
ts=[0,.9,2.6,4.3,5.9,7.7,10.7,13.6,15.7,17.3,19.2,21.4,24.2,26.4,29.2]
d=tempfile.mkdtemp(); F=[]
for i,t in enumerate(ts):
    p=f'{d}/{i}.png'; subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i','reel_pilgi_14days.mp4','-frames:v','1',p],check=True); F.append(Image.open(p).convert('RGB'))
font=ImageFont.load_default(size=26)
W=24+5*(390+24); mob_y=80+3*(640+56)+30
S=Image.new('RGB',(W,mob_y+60+844+40),'#3A3D44'); D=ImageDraw.Draw(S)
D.text((24,24),'reel_pilgi_14days.mp4  |  frames (1/3 scale)',fill='white',font=font)
for i,f in enumerate(F):
    x=39+(i%5)*414; y=80+(i//5)*696; S.paste(f.resize((360,640),Image.LANCZOS),(x,y)); D.text((x,y+650),f't = {ts[i]:.1f}s',fill='#C9CEDA',font=font)
D.text((24,mob_y),'390 px mobile preview (390 x 693) : hook / table / decision / CTA + cover',fill='white',font=font)
mob=[F[2],F[5],F[6],F[12],Image.open('cover_1080x1920.png').convert('RGB')]
for i,f in enumerate(mob):
    S.paste(f.resize((390,693),Image.LANCZOS),(24+i*414,mob_y+56))
S.save('contactsheet.png')
