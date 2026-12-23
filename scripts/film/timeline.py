"""Ritmo del vídeo: qué momento de la escena (0 a 111) toca en cada imagen, a 30 por segundo."""
import numpy as np
from scipy.interpolate import PchipInterpolator
FPS=30
KEYS=((0,0),(2.8,23),(5.2,43),(10.0,78),(12.7,106),(13.5,111))   # segundo, momento
_f=PchipInterpolator(*zip(*KEYS));COUNT=int(KEYS[-1][0]*FPS)+1
def moment(n): return float(min(111,_f(n/FPS)))
def fast(f): return 19.5<f<44 or 77<f<107      # lo rápido se calcula imagen a imagen; el resto se interpola
FAST=[n for n in range(COUNT) if fast(moment(n))]
