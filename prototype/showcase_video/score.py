#!/usr/bin/env python3
"""The music bed: slow pads and a soft pulse, made here so the film carries no licensed track.
python3 score.py SECONDS OUT.wav"""
import sys, wave
import numpy as np
dur = float(sys.argv[1]); out = sys.argv[2]; sr = 44100; n = int(dur * sr); t = np.arange(n) / sr
rng = np.random.default_rng(7)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
CH = [[48, 55, 64, 67, 74], [45, 52, 60, 64, 67], [41, 53, 60, 64, 69], [43, 55, 59, 62, 69]]  # C add9, A minor 7, F major 7, G 6/9
bar = 6.0; L = np.zeros(n); R = np.zeros(n)
def add(sig, start, pan):
    i = int(start * sr); j = min(n, i + len(sig)); 
    if i >= n: return
    L[i:j] += sig[:j - i] * (1 - pan); R[i:j] += sig[:j - i] * pan
nb = int(np.ceil(dur / bar))
for b in range(nb):
    ch = CH[b % 4] if b < nb - 1 else CH[0]
    m = int((bar + 3) * sr); tt = np.arange(m) / sr
    env = np.minimum(1, tt / 2.2) * np.minimum(1, (bar + 3 - tt) / 3.0)
    for k, note in enumerate(ch):
        f = mtof(note); s = np.zeros(m)
        for det in (-0.07, 0.06):
            ph = 2 * np.pi * (f * 2 ** (det / 12)) * tt
            s += np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.07 * np.sin(3 * ph)
        add(s * env * (0.05 if k else 0.075) * (1 + 0.12 * np.sin(2 * np.pi * 0.11 * tt + k)), b * bar, 0.3 + 0.1 * k)
    # a soft pulse: eight plucks a bar on chord tones, an octave up
    for q in range(8):
        note = ch[1 + (q * 2 + b) % 4] + 12; m2 = int(1.6 * sr); t2 = np.arange(m2) / sr
        s = np.sin(2 * np.pi * mtof(note) * t2) * np.exp(-t2 * 3.2) * np.minimum(1, t2 / 0.012)
        add(s * (0.035 if q % 2 else 0.05), b * bar + q * bar / 8, 0.5 + 0.3 * np.sin(q * 1.7 + b))
fade = np.minimum(1, t / 1.5) * np.minimum(1, (dur - t) / 3.0)
x = np.stack([L, R], 1) * fade[:, None]; x = x / np.max(np.abs(x)) * 0.7
w = wave.open(out, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
