#!/usr/bin/env python3
"""Builds film.html from film.src.html: crops the captures in shots/ to the regions the film shows (into crops/, which is committed; the raw captures are not),
masks the one email address a public page carries, makes the QR code, and writes the narration layout, the
feature positions and the figures into the page. python3 build.py"""
import json, os
from PIL import Image, ImageFilter
import qrcode
Image.MAX_IMAGE_PIXELS = None
H = os.path.dirname(os.path.abspath(__file__)); os.chdir(H); os.makedirs('crops', exist_ok=True)
META = json.load(open('shots/meta.json')); FACTS = json.load(open('facts.json')); LAYOUT = json.load(open('narration_layout.json'))
# name: (capture, first page row, last page row). The funding crop stops above the first college row; the Quick Adopt
# crop starts below the table's note (the brief: do not feature it).
CROPS = {'portal': ('portal', 0, 2400), 'cabrillo': ('cabrillo', 0, 1500), 'adopt': ('adopt_nonmil', 285, 1640), 'funding': ('funding', 0, 1104),
         'dashboard': ('dashboard', 0, 1080), 'cplai': ('cplai', 0, 1400), 'cplai2': ('cplai_secplus', 0, 2150), 'sierra': ('sierra', 0, 1080), 'sierra2': ('sierra_typed', 0, 1080)}
shots = {}
for name, (src, y0, y1) in CROPS.items():
    png = 'shots/%s.png' % src
    if not os.path.exists(png):  # no fresh capture here: the committed crop stands
        w, h = Image.open('crops/%s.jpg' % name).size; shots[name] = {'src': 'crops/%s.jpg' % name, 'y0': y0, 'h': h // 2}; continue
    im = Image.open(png).convert('RGB'); y1 = min(y1, im.height // 2); im = im.crop((0, y0 * 2, im.width, y1 * 2))
    if name == 'cabrillo':  # a staff email on a public page: masked all the same
        b = META['cabrillo']['boxes']['email']; r = (b['x'] * 2 + 60, b['y'] * 2, (b['x'] + b['w']) * 2, (b['y'] + b['h']) * 2)
        im.paste(im.crop(r).filter(ImageFilter.GaussianBlur(14)), r)
    if name in ('sierra', 'sierra2'):  # the team address in the page's footer: covered with the footer's own color
        b = META['sierra']['boxes']['beta']; r = (b['x'] * 2 - 4, (b['y'] + 21) * 2, (b['x'] + 190) * 2, (b['y'] + b['h']) * 2 + 2)
        im.paste(im.getpixel((b['x'] * 2 - 40, (b['y'] + 30) * 2)), r)
    im.save('crops/%s.jpg' % name, quality=90); shots[name] = {'src': 'crops/%s.jpg' % name, 'y0': y0, 'h': y1 - y0}
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, box_size=20, border=3); q.add_data(FACTS['qr_url']); q.make(fit=True)
q.make_image(fill_color='#051B40', back_color='white').save('crops/qr.png')
cfg = {'layout': LAYOUT, 'shots': shots, 'boxes': {k: v['boxes'] for k, v in META.items() if isinstance(v, dict)}, 'facts': FACTS}
open('film.html', 'w', encoding='utf8').write(open('film.src.html', encoding='utf8').read().replace('__CFG__', json.dumps(cfg)))
print('wrote film.html: %.1f s, %d shots' % (LAYOUT['total'], len(shots)))
