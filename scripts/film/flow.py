"""Fotograma intermedio entre dos por flujo óptico en los dos sentidos."""
import cv2,numpy as np
D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def flows(a,b):
    ga,gb=[cv2.createCLAHE(2.0,(8,8)).apply(cv2.cvtColor(x,cv2.COLOR_BGR2GRAY)) for x in (a,b)]
    return D.calc(ga,gb,None),D.calc(gb,ga,None)
def mid(a,b,fl,t):
    if t<=.001: return a
    if t>=.999: return b
    f,g=fl;h,w=a.shape[:2];x,y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    # flujo en el instante t, aproximado con los dos sentidos
    ft0=-(1-t)*t*f+t*t*g; ft1=(1-t)**2*f-t*(1-t)*g
    A=cv2.remap(a,x+ft0[...,0],y+ft0[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    B=cv2.remap(b,x+ft1[...,0],y+ft1[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    return np.clip(A*(1-t)+B*t,0,255).astype(np.uint8)
