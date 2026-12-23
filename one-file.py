#!/usr/bin/env python3
"""Packs Maquette into a single HTML file that opens without a website: python3 one-file.py ../Maquette.html"""
import base64, json, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__))); out = sys.argv[1] if len(sys.argv) > 1 else '../Maquette.html'
text = lambda p: open(p, encoding='utf-8').read(); data = lambda p, kind: f'data:{kind};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
page = text('page.html'); css = text('style.css').replace('vendor/geologica-latin.woff2', data('vendor/geologica-latin.woff2', 'font/woff2'))
page = page.replace('<link rel="stylesheet" href="style.css">', '<style data-file="style.css">\n' + css + '</style>')
page = page.replace('<link rel="stylesheet" href="home.css">', '<style data-file="home.css">\n' + text('home.css') + '</style>')
page = page.replace('<link rel="manifest" href="manifest.json">', '').replace('<script src="logo.js"></script>\n', '')
page = page.replace('icons/maquette-180.png', data('icons/maquette-180.png', 'image/png')).replace('icons/maquette-192.png', data('icons/maquette-192.png', 'image/png'))
page = re.sub(r'<script src="([^"]+)"></script>', lambda m: f'<script data-file="{m[1]}">\n' + re.sub(r'</(script)', r'<\\/\1', text(m[1]), flags=re.I) + '\n</script>', page)
pics = {p[:-4]: data('styles/' + p, 'image/jpeg') for p in sorted(os.listdir('styles')) if p.endswith('.jpg')}
page = page.replace('<script data-file="skin.js">', '<script>Styles.pics = ' + json.dumps(pics) + '</script>\n<script data-file="skin.js">')
asleep = ''.join(f'<script type="text/plain" data-file="{p}">\n' + re.sub(r'</(script)', r'<\\/\1', text(p), flags=re.I) + '\n</script>\n' for p in ('vendor/pdf-4.7.76.js', 'vendor/pdf-letters-4.7.76.js'))
page = page.replace('<script data-file="compat.js">', asleep + '<script data-file="compat.js">')        # the PDF reader waits here until a PDF is opened
assert not re.search(r'<script src=|href="(style|home)\.css"', page), 'a part was left out'
open(out, 'w', encoding='utf-8').write(page); print(out, round(os.path.getsize(out) / 1e6, 2), 'MB')
