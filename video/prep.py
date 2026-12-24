"""Prepares the photo and CV crops. Grading, cropping and background removal only:
the face and body are never altered."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A='assets/'
src=Image.open(A+'portrait.jpg').convert('L'); W,H=src.size
g=np.asarray(src,float)/255
alpha=np.asarray(Image.open(A+'cutout.png').convert('RGBA'))[...,3].astype(float)/255
# The automatic mask leaves holes in the bright shirt, arm and forehead; fill them back in.
S=2
poly=Image.new('L',(W*S,H*S),0); d=ImageDraw.Draw(poly)
def P(pts): d.polygon([(x*S,y*S) for x,y in pts],fill=255)
P([(585,1015),(560,1125),(500,1230),(432,1325),(395,1390),(345,1480),(322,1552),(322,1600),(700,1700),(900,1500),(900,1100),(700,1000)])
P([(0,1408),(90,1428),(180,1475),(250,1530),(320,1560),(420,1600),(600,1640),(900,1900),(920,1950),(870,2015),(800,2022),(700,1995),(560,1935),(380,1845),(250,1755),(150,1690),(70,1662),(0,1655)])
P([(395,1850),(372,1960),(352,2112),(1240,2112),(1240,1700),(900,1700),(920,1950),(860,2010),(780,2015)])
P([(402,350),(372,395),(350,440),(337,490),(342,560),(420,600),(620,430),(610,335),(480,330)])
poly=np.asarray(poly.resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2)),float)/255
alpha=np.maximum(alpha,poly)
# drop the background blob at bottom right
yy,xx=np.mgrid[0:H,0:W]
edge=1335-np.clip((yy-1600)/512,0,1)*95
alpha*=np.clip((edge-xx)/4+1,0,1)
lo=np.where(yy>1380,.45,.06); alpha=np.clip((alpha-lo)/(.94-lo),0,1)
# remove stray hairs that would show up as spurs in the outline
top=Image.fromarray((alpha*255).astype('uint8')).filter(ImageFilter.MinFilter(17)).filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(1.5))
alpha=np.where(yy<250,np.minimum(alpha,np.asarray(top,float)/255),alpha)
blur=lambda r:np.asarray(src.filter(ImageFilter.GaussianBlur(r)),float)/255
c=g+.75*(g-blur(70))+.5*(g-blur(6))          # local contrast, then a film-style curve
c=np.clip((c-.04)/.98,0,1)**1.22
f=np.clip(c+.10*np.sin((c-.5)*2*np.pi)*.8,0,1)*.98
rgb=(f*255).astype('uint8')
Image.merge('LA',(Image.fromarray(rgb),Image.fromarray((alpha*255).astype('uint8')))).convert('RGBA').save(A+'cut.png')
bg=(f**1.5)*.34
Image.fromarray(((f*alpha+bg*(1-alpha))*255).astype('uint8')).convert('RGB').save(A+'scene.jpg',quality=95)
# sticker outline
m=Image.fromarray((np.where(alpha>.5,1,0)*255).astype('uint8'))
o=m.resize((W//2,H//2)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(3)).point(lambda v:255 if v>150 else int(max(0,(v-100)*5.1))).resize((W,H),Image.LANCZOS)
Image.merge('LA',(Image.new('L',(W,H),255),o)).convert('RGBA').save(A+'outline.png')
# halftone version of the cutout, for the close crop
cell=11; ang=np.deg2rad(38)
u=(xx*np.cos(ang)+yy*np.sin(ang))/cell; v=(-xx*np.sin(ang)+yy*np.cos(ang))/cell
fb=np.asarray(Image.fromarray(rgb).filter(ImageFilter.GaussianBlur(3)),float)/255
dist=np.sqrt((u-np.round(u))**2+(v-np.round(v))**2); rad=np.sqrt(np.clip(1-fb**.62,0,1))*.74
ink=np.clip((rad-dist)*cell/1.3+.5,0,1)
Image.merge('LA',(Image.new('L',(W,H),10),Image.fromarray((ink*alpha*255).astype('uint8')))).convert('RGBA').save(A+'halftone.png')
# paper list page: blank the running header so no fragment of it shows
cp=Image.open(A+'cv-paper-page.png').convert('RGB'); ImageDraw.Draw(cp).rectangle((0,0,cp.width,int(72*400/72)),fill='white'); cp.save(A+'cv-page.png')
# CV crops: the two lines only, so no contact details, dates or account numbers are included
pg=Image.open(A+'cv-award-page.png').convert('L'); k=600/72
pg.crop((int(60*k),int(594.6*k),int(560*k),int(620.6*k))).save(A+'award.png')
