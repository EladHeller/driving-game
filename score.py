# Render from the project root with python score.py then ffmpeg -i groove.wav -b:a 144k dist/groove.mp3
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
R=32000; beat=60/112; N=round(R*beat*128); mix=np.zeros((N,2));rng=np.random.default_rng(35)
def put(b,y,pan=0):
 i=round(b*beat*R)%N;n=min(len(y),N-i)
 y=y[:,None]*np.array([1-pan,1+pan])[None,:]
 mix[i:i+n]+=y[:n]
 if len(y)>n:mix[:len(y)-n]+=y[n:]
def note(b,key,dur,vol,kind,p=0):
 t=np.arange(int((beat*dur+.2)*R))/R;u=t*np.pi*2*440*2**((key-69)/12)
 env=(1-np.exp(-t*180))*np.exp(-np.maximum(0,t-dur*beat)*32)
 if kind=='bass':y=(np.sin(u+.4*np.sin(u)*np.exp(-14*t))+.36*np.sin(2*u)+.13*np.sin(3*u))*np.exp(-2*t)
 elif kind=='keys':y=(np.sin(u+.75*np.sin(2*u)*np.exp(-7*t))+.22*np.sin(2.003*u))*np.exp(-3*t)
 elif kind=='pluck':y=sum(np.sin(u*j)*np.exp(-j*t*5)/j**.75 for j in range(1,8))
 else:
  u+=.05*np.sin(32*t);y=(np.sin(u)+.26*np.sin(2*u)+.2*np.sin(3*u))*np.exp(-2*t)*(1-np.exp(-30*t))
 put(b,y*env*vol,p)
 if kind=='lead':put(b+.75,y*env*vol*.21,-.35)
def drum(b,k,v):
 t=np.arange(R//2)/R
 def noise(f):return sosfilt(butter(2,f,fs=R,btype='highpass',output='sos'),rng.normal(size=len(t)))
 if k=='k': y=np.sin(2*np.pi*(51*t+2.3*(1-np.exp(-41*t))))*np.exp(-10*t)+noise(2100)*np.exp(-300*t)*.14
 elif k=='s':y=noise(1200)*np.exp(-18*t)*.46+np.sin(1170*t)*np.exp(-34*t)*.44
 else:y=noise(7500)*np.exp((-17 if k=='o' else -70)*t)
 put(b,y*v,.28 if k in 'oh' else 0)
chords=[(29,[57,60,64,67]),(28,[55,59,62,67]),(26,[53,57,60,64]),(31,[53,57,59,62]),(24,[52,55,59,62]),(33,[55,60,64,67]),(26,[53,57,60,64]),(31,[53,57,60,62])]
mel=[[72,76,79,81,79],[76,74,71,74],[72,69,72,76,74],[71,74,79],[79,76,74,72,67],[69,72,76,79],[77,76,72,69,72],[74,71,67]]
for bar in range(32):
 b=bar*4;i=bar%8;root,keys=chords[i]
 for j in [0,1.5,2,3.5] if i%2==0 else [0,.75,2,2.75]:drum(b+j,'k',.54)
 for j in [1,3]:drum(b+j,'s',.38);drum(b+j+.012,'s',.18)
 for j in range(8):drum(b+j*.5+(.016 if j%2 else 0),'o' if j==7 and i%2 else 'h',.092 if j%2 else .052)
 for j,k,d in [(0,0,.67),(.75,12,.2),(1.5,7,.4),(2,0,.38),(2.75,12,.23),(3.5,7,.24)]:note(b+j,root+k,d,.28,'bass')
 for j in [0,1.5,2.5] if i%2==0 else [.5,1.75,3]:
  for m,k in enumerate(keys):note(b+j+.009*m,k,.47,.084,'keys',-.19)
 for j in [.51,1.26,2.51,3.51]:
  for m,k in enumerate(keys[1:]):note(b+j+.007*m,k+12,.089,.033,'pluck',.45)
 if bar<16 or bar>=24 or i%2:
  for j,k in zip([.25,.77,1.5,2.25,3] if bar<8 or bar>=24 else [0,.51,1.26,2,2.76],mel[i] if bar<8 or bar>=24 else mel[i][::-1]):note(b+j,k,.39,.118,'lead',.1)
 if i==7:
  for j in [.5,.75,.875]:drum(b+3+j,'s',.17)
mix=np.tanh(mix*1.25)*.92
print(mix.shape,np.max(abs(mix)),np.sqrt(np.mean(mix**2)))
write('groove.wav',R,(mix*32767).astype('int16'))
