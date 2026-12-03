#!/usr/bin/env python3
"""Writes social/reel-music.mp3: the short original backing tune for the daily reel.
Only needed if the tune is to be changed; the daily run just uses the mp3.
Needs: pip install --no-deps tinysoundfont, numpy, ffmpeg and a General MIDI soundfont."""
import numpy as np, tinysoundfont, wave, subprocess, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SF = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/sounds/sf2/default-GM.sf2"
SR = 44100; synth = tinysoundfont.Synth(samplerate=SR); sf = synth.sfload(SF)
for ch, prog in ((0, 110), (1, 25), (2, 32), (3, 72)): synth.program_select(ch, sf, 0, prog)   # fiddle, steel guitar, bass, whistle
synth.program_select(9, sf, 128, 0)                                                             # drums
BPM = 120; e = 60 / BPM / 2; D = 62; ev = []
def note(t, d, ch, k, v): ev.append((t, 1, ch, k, v)); ev.append((t + d * 0.92, 0, ch, k, 0))
# An original eight-bar reel in D: steps above D, one bar per row.
bars = [[9, 12, 14, 12, 9, 7, 5, 7], [9, 7, 5, 2, 4, 5, 7, 9], [9, 12, 14, 16, 14, 12, 9, 7], [5, 7, 9, 7, 5, 2, 2, 2],
        [9, 12, 14, 12, 9, 7, 5, 7], [9, 7, 5, 2, 4, 5, 7, 9], [14, 16, 17, 16, 14, 12, 9, 12], [14, 12, 9, 7, 14, 14, 14, 14]]
chords = [[50, 57, 62, 66], [55, 59, 62, 67], [50, 57, 62, 66], [57, 61, 64, 69], [50, 57, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69], [50, 57, 62, 66]]
roots = [38, 43, 38, 45, 38, 43, 45, 38]
t = 0.0
for bi, (mel, ch, root) in enumerate(zip(bars, chords, roots)):
    last = bi == len(bars) - 1
    for i, s in enumerate(mel):
        if last and i >= 4:
            if i == 4: note(t + i * e, e * 4, 0, D + s, 105); note(t + i * e, e * 4, 3, D + s + 12, 80)
            continue
        note(t + i * e, e, 0, D + s, 96 if i % 2 == 0 else 80)
        if bi >= 4: note(t + i * e, e, 3, D + s + 12, 62)
    for i in range(8):
        if last and i > 4: break
        for j, k in enumerate(ch): note(t + i * e + j * 0.006, e * 0.8, 1, k, 78 if i % 2 else 62)
    for i in (0, 4): note(t + i * e, e * 3, 2, root, 100)
    note(t + 3 * e, e, 2, root + 7, 85)
    for i in range(8):
        if last and i > 4: break
        if i in (0, 4): note(t + i * e, e, 9, 36, 110)
        if i in (2, 6): note(t + i * e, e, 9, 39, 96)
        note(t + i * e, e, 9, 42, 48 if i % 2 else 62)
    t += 8 * e
note(t - 4 * e, e * 4, 9, 49, 90)
total = t + 1.5; ev.sort(key=lambda x: (x[0], x[1]))
out = np.zeros((int(total * SR), 2), dtype=np.float32); pos = 0
def pull(n):
    global pos
    if n <= 0: return
    buf = np.frombuffer(bytes(synth.generate(n)), dtype=np.float32).reshape(-1, 2); out[pos:pos + len(buf)] = buf[:len(out) - pos]; pos += len(buf)
for tm, on, ch, k, v in ev:
    pull(int(tm * SR) - pos)
    synth.noteon(ch, k, v) if on else synth.noteoff(ch, k)
pull(len(out) - pos)
out /= max(1e-6, float(np.abs(out).max())) / 0.89
wav = "/tmp/reel-music.wav"
with wave.open(wav, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
subprocess.check_call(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af", "acompressor=threshold=-14dB:ratio=3:makeup=2,alimiter=limit=0.95", "-b:a", "160k", os.path.join(ROOT, "social", "reel-music.mp3")])
print("seconds", round(total, 2))
