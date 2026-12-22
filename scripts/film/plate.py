"""Letras de la placa, trazadas a mano sobre la foto oficial rectificada: escribe platemask.png."""
import cv2,numpy as np
S=2;W,H=1200*S,1280*S;m=np.zeros((H,W),np.uint8)
def pl(p,w,closed=False): cv2.polylines(m,[np.int32(np.array(p)*S*16)],closed,255,int(w*S),cv2.LINE_AA,4)
def arc(cx,cy,rx,ry,a0,a1,w,n=60):
    t=np.radians(np.linspace(a0,a1,n));pl(np.c_[cx+rx*np.cos(t),cy+ry*np.sin(t)],w)
w=22
# خمرة
for x in (175,226): cv2.circle(m,(x*S,241*S),14*S,255,-1,cv2.LINE_AA)
cv2.circle(m,(974*S,234*S),15*S,255,-1,cv2.LINE_AA)
def se(cx,cy,rx,ry,w,e=2.4):
    t=np.linspace(0,2*np.pi,120);c,s=np.cos(t),np.sin(t);pl(np.c_[cx+rx*np.sign(c)*abs(c)**(2/e),cy+ry*np.sign(s)*abs(s)**(2/e)],w,True)
se(201,390,73,96,w)
pl([(373,288),(373,470)],w);arc(303,470,70,104,0,125,w)
pl([(373,482),(520,482)],w);arc(520,430,52,52,0,90,w)
se(645,424,68,92,w);
arc(768,425,52,57,90,180,w);pl([(768,482),(1062,482),(1062,392)],w);arc(972,392,90,108,-90,0,w);arc(972,368,80,84,-90,-155,w)
# KHAMRAH
w=17;y0,y1=628,718
def H_(x,wd): pl([(x,y0),(x,y1)],w);pl([(x+wd,y0),(x+wd,y1)],w);pl([(x,673),(x+wd,673)],w)
def A_(x,wd): pl([(x,y1),(x+wd/2,y0),(x+wd,y1)],w);pl([(x+wd*.2,693),(x+wd*.8,693)],w)
pl([(114,y0),(114,y1)],w);pl([(202,y0),(120,676)],w);pl([(146,664),(208,y1)],w)
H_(247,92);A_(382,102);pl([(524,y1),(524,y0),(585,696),(646,y0),(646,y1)],w)
pl([(695,y1),(695,y0),(760,y0)],w);arc(760,656,25,28,-90,90,w);pl([(760,684),(695,684)],w);pl([(752,686),(786,y1)],w)
A_(826,102);H_(970,96)
# Lattafa
w=13
pl([(306,920),(306,1038),(385,1038)],w)
def a_(x):
    pl([(x,962),(x+62,962)],w);arc(x+62,980,18,18,-90,0,w);pl([(x+80,980),(x+80,1038),(x+18,1038)],w);arc(x+18,1020,18,18,90,270,w);pl([(x+18,1002),(x+80,1002)],w)
def t_(x): pl([(x,925),(x,1020)],w);arc(x+18,1020,18,18,90,180,w);pl([(x+18,1038),(x+42,1038)],w);pl([(x,962),(x+40,962)],w)
a_(415);t_(522);t_(577);a_(643)
pl([(752,1038),(752,940)],w);arc(772,934,20,20,-180,-90,w);pl([(772,914),(796,914)],w);pl([(752,962),(790,962)],w)
a_(806)
m=cv2.GaussianBlur(m,(0,0),1.6);cv2.imwrite('platemask.png',m)
