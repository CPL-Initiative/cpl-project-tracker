#!/usr/bin/env python3
"""Reads each scene of narration.json in the ElevenLabs voice it names, once, and lays the clips out.

  python3 narrate.py           # read any scene whose clip is missing or was read from other text; then lay out
  python3 narrate.py --check   # fail if a committed clip was read from other text

Writes voice/<id>.mp3 and voice/<id>.json (the spoken text, its sha, the character timings), narration.mp3 (the
whole track) and narration_layout.json (each scene's start, speech span and captions). The key is never in this
file: the session's network proxy adds it (set XI_API_KEY to send one yourself).
"""
import base64, hashlib, json, os, re, subprocess, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); N = json.load(open(os.path.join(HERE, 'narration.json'), encoding='utf8'))
V = N['voice']; VO = os.path.join(HERE, 'voice'); os.makedirs(VO, exist_ok=True)

def say(text):
    for a, b in N['say']: text = text.replace(a, b)
    return text
def sha(s): return hashlib.sha256(s.encode()).hexdigest()[:16]
def chunks(text):
    """Caption chunks: sentences, split again at a comma when longer than 84 characters."""
    out = []
    for s in re.split(r'(?<=[.?!])\s+', text.strip()):
        s = s.strip(); parts = [s]
        while any(len(p) > 84 for p in parts):
            nxt = []
            for p in parts:
                if len(p) <= 84: nxt.append(p); continue
                cs = [m.end() for m in re.finditer(r', ', p)]
                if not cs: nxt.append(p); continue
                c = min(cs, key=lambda i: abs(i - len(p) / 2)); nxt += [p[:c].strip(), p[c:].strip()]
            if nxt == parts: break
            parts = nxt
        out += parts
    return out
def read(scene, i):
    S = N['scenes']; body = {'text': say(scene['text']), 'model_id': V['model_id'], 'voice_settings': V['settings']}
    if i: body['previous_text'] = say(S[i - 1]['text'])[-300:]
    if i < len(S) - 1: body['next_text'] = say(S[i + 1]['text'])[:300]
    h = {'Content-Type': 'application/json'}
    if os.environ.get('XI_API_KEY'): h['xi-api-key'] = os.environ['XI_API_KEY']
    rq = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/%s/with-timestamps?output_format=mp3_44100_128' % V['voice_id'], json.dumps(body).encode(), h)
    d = json.load(urllib.request.urlopen(rq, timeout=180))
    open(os.path.join(VO, scene['id'] + '.mp3'), 'wb').write(base64.b64decode(d['audio_base64']))
    a = d['alignment']
    json.dump({'said': body['text'], 'sha': sha(body['text']), 'chars': a['characters'], 'start': a['character_start_times_seconds'], 'end': a['character_end_times_seconds']},
              open(os.path.join(VO, scene['id'] + '.json'), 'w'))
def main():
    check = '--check' in sys.argv; t = 0.0; layout = []; inputs = []; filt = []
    for i, sc in enumerate(N['scenes']):
        jp = os.path.join(VO, sc['id'] + '.json'); ok = os.path.exists(jp) and json.load(open(jp))['sha'] == sha(say(sc['text']))
        if not ok:
            if check: sys.exit('clip %s was read from other text' % sc['id'])
            print('reading', sc['id']); read(sc, i)
        a = json.load(open(jp)); said = a['said']; dur = a['end'][-1]
        start = t; sp0 = start + sc['lead']; caps = []; pos = 0
        for c in chunks(sc['text']):
            sc_say = say(c + ' ').strip(); j = said.find(sc_say, pos)
            if j < 0: sys.exit('caption not found in %s: %s' % (sc['id'], c))
            k = j + len(sc_say) - 1; pos = k + 1
            caps.append({'start': round(sp0 + a['start'][j], 3), 'end': round(sp0 + a['end'][k], 3), 'text': c})
        for x, y in zip(caps, caps[1:]): x['end'] = y['start']
        caps[-1]['end'] = round(caps[-1]['end'] + 0.5, 3)
        t = sp0 + dur + sc['air']
        layout.append({'id': sc['id'], 'label': sc['label'], 'start': round(start, 3), 'speech_start': round(sp0, 3), 'speech_end': round(sp0 + dur, 3), 'end': round(t, 3), 'captions': caps})
        inputs += ['-i', os.path.join(VO, sc['id'] + '.mp3')]; filt.append('[%d:a]adelay=%d:all=1[a%d]' % (i, round(sp0 * 1000), i))
    if check: print('every clip matches its text'); return
    n = len(layout); fc = ';'.join(filt) + ';' + ''.join('[a%d]' % i for i in range(n)) + 'amix=inputs=%d:normalize=0:duration=longest[o]' % n
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error'] + inputs + ['-filter_complex', fc, '-map', '[o]', '-t', str(round(t, 2)), '-b:a', '192k', os.path.join(HERE, 'narration.mp3')], check=True)
    json.dump({'total': round(t, 3), 'scenes': layout}, open(os.path.join(HERE, 'narration_layout.json'), 'w'), indent=1)
    print('total %.1f s' % t); [print('  %-8s %6.1f to %6.1f  (%d captions)' % (s['id'], s['start'], s['end'], len(s['captions']))) for s in layout]
main()
