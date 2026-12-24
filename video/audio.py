"""Original soundtrack for MOTIVE: UNKNOWN. 24 bars at 120 BPM = 48.0 s. Everything is synthesised here."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
import os
SR=48000; BPM=120; BEAT=60/BPM; S16=BEAT/4; DUR=48.0; N=int(SR*DUR)
rng=np.random.default_rng(89)
mix={k:np.zeros((N+SR*4,2)) for k in ('drums','bass','bell','pad','fx')}
def T(d): return np.arange(int(d*SR))/SR
def at(bar,beat=1.0): return ((bar-1)*4+(beat-1))*BEAT
def put(bus,t,x,g=1.0,pan=0.0):
    i=int(round(t*SR)); x=np.asarray(x)
    if x.ndim==1:
        a=(pan+1)*np.pi/4; x=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2
    b=mix[bus]; e=min(len(b),i+len(x)); b[i:e]+=x[:e-i]*g
def filt(x,kind,f,o=2):
    return sosfilt(butter(o,np.array(f)/(SR/2) if np.ndim(f) else f/(SR/2),kind,output='sos'),x,axis=0)
def env(n,a=.002,r=.02):
    e=np.ones(n); A=max(1,int(a*SR)); R=max(1,int(r*SR)); e[:A]=np.linspace(0,1,A); e[-R:]*=np.linspace(1,0,R); return e
def noise(d): return rng.standard_normal(int(d*SR))
def hz(m): return 440*2**((m-69)/12)
def sat(x,d): return np.tanh(x*d)/np.tanh(d)
def reverb_ir(d,bright=6000):
    t=T(d); ir=np.stack([noise(d),noise(d)],1)*np.exp(-t*6.0/d)[:,None]; return filt(ir,'lowpass',bright)/np.sqrt(len(t))*1.6
IR=reverb_ir(2.6); IRS=reverb_ir(.9)
def verb(x,ir=IR,wet=.5):
    x=np.stack([x,x],1) if x.ndim==1 else x
    w=np.stack([fftconvolve(x[:,c],ir[:,c]) for c in (0,1)],1); w[:len(x)]+=0; out=w*wet; out[:len(x)]+=x; return out
# ---------- instruments
def kick(d=.34,f0=190,f1=46,drive=3.2):
    t=T(d); f=f1+(f0-f1)*np.exp(-t*38); ph=2*np.pi*np.cumsum(f)/SR
    x=np.sin(ph)*np.exp(-t*8.5); x[:240]+=noise(.005)*.35*np.linspace(1,0,240); return sat(x,drive)*env(len(t),.0005,.05)
def clap(d=.28):
    t=T(d); x=np.zeros(len(t))
    for o in (0,.011,.022,.031):
        i=int(o*SR); x[i:]+=noise(d)[:len(t)-i]*np.exp(-t[:len(t)-i]*(90 if o<.03 else 17))
    return sat(filt(x,'bandpass',[900,7500]),1.6)*env(len(t))
def hat(d=.05,o=False):
    d=.22 if o else d; t=T(d); return filt(noise(d),'highpass',7800)*np.exp(-t*(16 if o else 75))*.7
def cowbell(m,d=.30,drive=2.6):
    t=T(d); f=hz(m); x=np.sign(np.sin(2*np.pi*f*t))*.55+np.sign(np.sin(2*np.pi*f*1.504*t))*.45
    x=filt(x,'bandpass',[f*.85,min(f*5,16000)]); e=np.exp(-t*30)*.6+np.exp(-t*8)*.4; return sat(x*e,drive)*env(len(t),.001,.03)
def b808(m,d,drive=5,slide=None):
    t=T(d); f=np.full(len(t),hz(m)); 
    if slide is not None: f=np.linspace(0,1,len(t))**3*(hz(slide)-hz(m))+hz(m)
    ph=2*np.pi*np.cumsum(f)/SR; x=np.sin(ph)+.25*np.sin(2*ph); y=x*np.exp(-t*1.4); g=np.tanh(y*14+.35)-np.tanh(.35); return (filt(sat(y,drive),'lowpass',900)*.62+filt(g,'bandpass',[140,3800])*.55)*env(len(t),.003,.03)
def impact(d=2.6,f=38):
    t=T(d); fr=f+95*np.exp(-t*16); x=np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*2.2); n=filt(noise(d),'lowpass',1800)*np.exp(-t*7)*.8
    return verb(sat(x+n,2.4)*env(len(t),.0005,.2),IR,.35)
def stamp():
    t=T(.35); return verb(sat(np.sin(2*np.pi*(70+130*np.exp(-t*60))*t)*np.exp(-t*18)+filt(noise(.35),'bandpass',[300,3500])*np.exp(-t*45)*.9,2.2),IRS,.35)
def tick(f=2600,d=.03): t=T(d); return (filt(noise(d),'bandpass',[1500,7000])*.8+np.sin(2*np.pi*f*t)*.3)*np.exp(-t*160)
def whoosh(d=.5,up=True):
    t=T(d); n=noise(d); lo=filt(n,'bandpass',[250,900]); hi=filt(n,'bandpass',[1800,7000]); k=t/d if up else 1-t/d
    return (lo*(1-k)+hi*k)*np.sin(np.pi*np.clip(t/d,0,1))**1.5*.8
def beep(f,d=.09,sq=True): t=T(d); x=np.sin(2*np.pi*f*t); x=np.tanh(x*4)*.6 if sq else x; return x*env(len(t),.002,.02)
def ding(f=1567.98,d=1.4): t=T(d); return verb((np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*6))*np.exp(-t*4.2)*.6,IRS,.4)
def riser(d):
    t=T(d); k=t/d; f=110*2**(k*3); saw=2*((np.cumsum(f)/SR)%1)-1; n=noise(d); 
    return (filt(saw,'bandpass',[300,5000])*.35+filt(n,'highpass',2500)*.6*k)*k**2.2
def padchord(ms,d,cut=900,a=.4,r=.6,det=.006):
    t=T(d); L=np.zeros(len(t)); R=np.zeros(len(t))
    for m in ms:
        for s in (-1,0,1):
            f=hz(m)*(1+s*det); p=rng.random(); w=2*((f*t+p)%1)-1; L+=w*(1-.3*s); R+=w*(1+.3*s)
    x=np.stack([L,R],1)/len(ms)/3; return filt(x,'lowpass',cut,2)*env(len(t),a,r)[:,None]
def piano(m,d=2.5,v=1):
    t=T(d); f=hz(m); x=sum(np.sin(2*np.pi*f*h*np.sqrt(1+.0004*h*h)*t)*np.exp(-t*(1.1+.9*h))/h**1.25 for h in range(1,9)); return x*env(len(t),.003,.2)*v*.5
# ---------- key: F# phrygian-ish. root 30 = F#1
R0=30
RIFF_A=[(0,0),(3,0),(6,3),(8,0),(10,5),(12,3),(14,1)]
RIFF_B=[(0,0),(3,0),(6,3),(8,7),(10,6),(12,3),(14,-2)]
def riff(bar,which,octv=66,g=.5,fill=False,steps=range(16)):
    for s,n in which:
        if s in steps: put('bell',at(bar)+s*S16,cowbell(octv+n),g,(-.18 if s%4 else .18))
    if fill:
        for s in (13,15): put('bell',at(bar)+s*S16,cowbell(octv+12),g*.6,.3)
KICKS=[]
def K(t,g=1.0): put('drums',t,kick(),.95*g); KICKS.append(t)
def groove(bar,beats=(1,2,3,4),style=1,hats=True):
    for b in beats:
        t=at(bar,b); K(t)
        if style==2 and b in (2,4): K(t+3*S16,.8)
        if b in (2,4): put('drums',t,clap(),.62)
        if hats:
            for i,g in enumerate((.10,.17,.34,.17)): put('drums',t+i*S16,hat(o=(i==2)),g,.25 if i%2 else -.2)
def bass(bar,pat): 
    for s,l,n,*sl in pat: put('bass',at(bar)+s*S16,b808(R0+n,l*S16,slide=(R0+sl[0]) if sl else None),.62)
BA=[(0,3,0),(3,3,0),(6,2,3),(8,4,0),(12,2,1),(14,2,1,0)]
BB=[(0,3,0),(3,3,0),(6,2,3),(8,2,-2),(10,2,-2),(12,4,-4,0)]
# ===== BUILD
put('fx',at(1),impact(3.2,34),1.0); put('pad',at(1),padchord([30,37,42],8.2,300,.05,.5),.9)
put('fx',at(2)-.02,whoosh(.42,False),.5); put('fx',at(2,1.6),stamp(),.8); put('fx',at(2,3),stamp(),1.0); put('fx',at(2,2.7),whoosh(.15),.35)
for b in (1,3): put('fx',at(3,b),stamp(),.45); put('fx',at(3,b)+.04,tick(900,.05),.7)
def heart(t,g): 
    x=filt(kick(.3,90,44,1.5),'lowpass',160); put('fx',t,x,g); put('fx',t+.17,x,g*.6)
for bar in (3,): 
    for b in (1,3): heart(at(bar,b),.9)
put('pad',at(3),padchord([30,37,42,45],4.0,420,.2,.3),.7)
for i in range(7): put('fx',at(4)+.06+i*.0625,tick(2200+rng.integers(500)),.55,rng.uniform(-.2,.2))
put('pad',at(4),padchord([30,42],2.0,260,.1,.4),.6); put('fx',at(4,3)+0,whoosh(1.0),.12)
# bar 5: modem-style chirps, pulse
for i in range(14):
    f=rng.choice([1270,1070,2225,2025,980,1650])*.5; put('fx',at(5)+i*S16*.5+.02,beep(f,.055),.13,rng.uniform(-.6,.6))
n=filt(noise(.9),'bandpass',[700,2600]); t=T(.9); put('fx',at(5,3),n*(.5+.5*np.sign(np.sin(2*np.pi*31*t)))*env(len(t),.02,.3),.10); put('fx',at(5,3),whoosh(.5),.4)
put('pad',at(5),padchord([30,37,42,45],2.0,700,.05,.1),.8); put('pad',at(6),padchord([31,38,43,46],2.0,1000,.05,.1),.85)
for b in range(8): K(at(5)+b*BEAT,.5)
for b,f in ((1,880),(2,880),(3,1174.7)): put('fx',at(6,b),beep(f,.10),.30)
put('fx',at(6,4),ding(),.42); put('fx',at(5,3),riser(3.0),.55)
riff(6,RIFF_A,54,.22)
# bar 7: tape stop then one held note
d=.55; t=T(d); k=1-(t/d)**1.4; f=hz(42)*2*k+20; saw=2*((np.cumsum(f)/SR)%1)-1; put('fx',at(7),filt(saw,'lowpass',2200)*k*env(len(t),.002,.05),.55)
put('fx',at(7),impact(2.2,32),.75); put('fx',at(7,2),verb(piano(54,2.4),IR,.8),.55); put('fx',at(7,3.5),verb(piano(49,2.0),IR,.8),.32)
# bar 8: strips loading, stall, silence on beat 4
for i in range(9): put('fx',at(8)+i*.105,beep(300+i*55,.05),.24); put('fx',at(8)+i*.105,tick(),.4)
for i in range(3): put('fx',at(8,3)+i*.13,beep(240,.05),.26)
put('pad',at(8),padchord([30,31,42],1.5,500,.3,.01),.55)
# ===== DROP 1 (9-13)
def crash(t,g=.5): put('drums',t,filt(noise(1.8),'highpass',4200)*np.exp(-T(1.8)*2.4),g*.55)
put('fx',at(9),impact(2.8,36),1.15); crash(at(9),.7)
for bar in range(9,14): groove(bar)
for bar,p in ((9,BA),(10,BB),(11,BA),(12,BB),(13,BA)): bass(bar,p)
for bar,r in ((9,RIFF_A),(10,RIFF_B),(11,RIFF_A),(12,RIFF_B),(13,RIFF_A)): riff(bar,r,66,.46,bar in (10,12)); riff(bar,r,54,.18)
for bar in range(9,14): put('pad',at(bar),padchord([42,49,54] if bar%2 else [42,45,49],2.0,1500,.01,.05),.42)
for t in (at(10,1),at(10,2),at(11,3),at(13,3)): put('fx',t,impact(1.2,42),.42)
put('fx',at(10,3),stamp(),.9); put('fx',at(12)-.25,whoosh(.5),.5); put('fx',at(11),whoosh(.9),.4)
for i in range(12): put('fx',at(13,3)-1+i/12,tick(3000,.02),.35)
# ===== bar 14: hold music, then silence
hold=[(0,78),(1,82),(2,85),(3,82),(4,83),(5,80),(6,76),(7,80),(8,78),(9,82),(10,85),(11,90)]
for i,m in hold:
    tt=at(14)+i*BEAT/4; t=T(.24); x=(np.sin(2*np.pi*hz(m)*t)+.3*np.sin(4*np.pi*hz(m)*t))*np.exp(-t*7); put('fx',tt,filt(x,'bandpass',[400,3200]),.34)
for i,m in ((0,54),(2,61),(4,59),(6,56),(8,54),(10,61)): t=T(.2); put('fx',at(14)+i*BEAT/4,np.sin(2*np.pi*hz(m)*t)*np.exp(-t*9),.26)
for i in range(6): put('fx',at(14)+i*BEAT/2,filt(noise(.05),'highpass',6000)*np.exp(-T(.05)*80),.12)
# ===== BREAKDOWN 15-16
put('fx',at(15),impact(2.6,34),.6); put('pad',at(15),padchord([30,37,42,45],4.0,480,.2,.1),.8)
for i in range(8): put('fx',at(15)+i*BEAT,tick(1800 if i%2 else 2400,.04),.7)
for i in range(9): put('fx',at(16,3)+.03+i*.055,tick(2300+rng.integers(700)),.5)
d=.42; t=T(d); f=700*(1-t/d)**1.2+90; put('fx',at(16,4)+.05,np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*env(len(t),.002,.03),.17)
put('fx',at(15),riser(3.9),.3); put('fx',at(15,2),stamp(),.35); put('fx',at(16),impact(1.6,36),.4)
# ===== DROP 2 (17-21)
t=T(.5); put('fx',at(17),filt(np.sign(np.sin(2*np.pi*98*t))+np.sign(np.sin(2*np.pi*103*t)),'lowpass',2200)*env(len(t),.002,.06),.26)
put('fx',at(17),impact(1.4,40),1.0); crash(at(17),.6); put('fx',at(17,3),impact(2.2,36),1.0); crash(at(17,3),.6)
for bar in (17,18,20,21): groove(bar,style=2); 
for bar,p in ((17,BA),(18,BB),(20,BA),(21,BB)): bass(bar,p)
for bar,r in ((17,RIFF_A),(18,RIFF_B),(20,RIFF_A),(21,RIFF_B)):
    riff(bar,r,66,.44,True); riff(bar,r,78,.20); put('pad',at(bar),padchord([42,49,54,61],2.0,2200,.01,.05),.42)
for b in (1,2,3,4): put('fx',at(18,b),stamp(),.7)
# bar 19: frying sizzle, then slam
s=noise(1.0); t=T(1.0); crackle=(rng.random(len(t))>.9988)*rng.standard_normal(len(t))*14
put('fx',at(19),(filt(s,'highpass',3500)*.30+filt(crackle,'bandpass',[1500,9000]))*env(len(t),.05,.01)*(.6+.4*t),.55)
put('pad',at(19),padchord([30,42],1.0,300,.05,.02),.6)
put('fx',at(19,3),impact(2.0,36),1.1); crash(at(19,3),.6); groove(19,beats=(3,4),style=2); bass(19,[(8,4,0),(12,2,1),(14,2,1,0)]); riff(19,RIFF_A,66,.44,steps=range(8,16)); riff(19,RIFF_A,78,.2,steps=range(8,16))
put('fx',at(20)-.2,whoosh(.4),.4); put('fx',at(20,3),impact(1.4,40),.6); put('fx',at(21),impact(1.4,40),.6); put('fx',at(21,3),impact(3.0,33),1.25); crash(at(21,3),.9)
# ===== PAYOFF
put('fx',at(22),stamp(),.3); put('pad',at(22),padchord([30,42],2.0,260,.1,.3),.6)
for i in range(8): put('fx',at(22,3)+.02+i*.0625,tick(1700),.55)
put('fx',at(23),impact(3.0,34),.55)
def warm(t0,ms,g=.5):
    for i,m in enumerate(ms): put('fx',t0+i*.012,verb(piano(m,3.2),IR,.55),g*.42,(-.4+.8*i/len(ms)))
warm(at(23),[38,50,57,62,66],1.0); put('pad',at(23),padchord([50,57,62,66],3.5,1300,.25,.25),.55)
warm(at(23,3),[69],.55); warm(at(23,4),[71],.5); warm(at(24),[43,55,59,62,74],1.0); warm(at(24,2),[73],.5); warm(at(24,3),[69],.5)
for i in range(2): put('fx',at(24,4)+i*.1,tick(2300),.35)
# ---------- mixdown
tt=np.arange(N+SR*4)/SR; duck=np.ones(len(tt))
for k in KICKS:
    i=int(k*SR); m=int(.26*SR); c=.30+.70*(np.arange(m)/m)**.7; duck[i:i+m]=np.minimum(duck[i:i+m],c)
mix['bass']*=duck[:,None]; mix['pad']*=(.35+.65*duck)[:,None]; mix['bell']*=(.7+.3*duck)[:,None]
bell=mix['bell']; bell=bell+.22*np.stack([fftconvolve(bell[:,c],IRS[:,c])[:len(bell)] for c in (0,1)],1)
music=mix['drums']*1.0+mix['bass']*.85+bell*1.35+mix['pad']*.6
music=music-.50*filt(music,'lowpass',72,1)+.35*filt(music,'highpass',2500,1)
music=np.tanh(music*1.35)/np.tanh(1.35)*.92
out=(music+mix['fx']*.62)[:N]
def gate(a,b,fade=.006):       # true silence where the storyboard asks for it
    i,j=int(a*SR),int(b*SR); f=int(fade*SR); out[i-f:i]*=np.linspace(1,0,f)[:,None]; out[i:j]=0
gate(at(8,4),at(9)); gate(at(14,4),at(15))
gate(at(24,4)-.01,at(24,4)); out[int(at(24,4)*SR):]*=.5; out[-int(.05*SR):]*=np.linspace(1,0,int(.05*SR))[:,None]
out=filt(out,'highpass',32); out=np.tanh(out*1.2)/np.tanh(1.2); out/=np.abs(out).max()/.80
os.makedirs('out',exist_ok=True); wavfile.write('out/track.wav',SR,(out*32767).astype('int16'))
for b in range(1,25): x=out[int(at(b)*SR):int(at(b+1)*SR)]; print(b,'rms %.1f dB peak %.2f'%(20*np.log10(np.sqrt((x**2).mean())+1e-9),np.abs(x).max()))
