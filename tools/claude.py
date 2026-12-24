"""claude.py APPDIR OUTDIR: the page for Claude's copy (Claude adds the frame of the page itself) and the list of files that go with it"""
import json, os, re, sys
A, O = sys.argv[1:3]; p = open(A + '/page.html', encoding='utf-8').read(); os.makedirs(O, exist_ok=True)
for cut in ('<!DOCTYPE html>\n', '<html lang="en">\n', '<head>\n', '<meta charset="utf-8">\n', '</head>\n<body>\n', '</body>\n', '</html>\n'):
    assert p.count(cut) == 1, (cut, p.count(cut)); p = p.replace(cut, '')
open(O + '/index.html', 'w', encoding='utf-8').write(p)
F = re.findall(r'<script src="([^"]+)"', p) + re.findall(r'<link rel="stylesheet" href="([^"]+)"', p) + ['manifest.json'] + re.findall(r'(icons/[\w-]+\.png)', p)
for f in ('works.js', 'plans.js', 'eye.js', 'style.css', 'app.js', 'rays.js', 'studio.js'):
    F += re.findall(r"['\"(`]((?:vendor|icons|styles)/[\w.-]+\.\w+)", open(f'{A}/{f}', encoding='utf-8').read()) + (re.findall(r"'([\w./-]+\.js)'", re.search(r'importScripts\((.*?)\)', open(f'{A}/{f}', encoding='utf-8').read(), re.S)[1]) if f == 'works.js' else [])
F += ['styles/' + q for q in os.listdir(A + '/styles') if q.endswith('.jpg')]; L = sorted({f for f in F if os.path.exists(f'{A}/{f}')}); print(len(L) + 1, 'files,', round(sum(os.path.getsize(f'{A}/{f}') for f in L) / 1e6, 2), 'MB; not there:', sorted({f for f in F if not os.path.exists(f'{A}/{f}')}))
json.dump([{'as': 'index.html', 'path': os.path.abspath(O + '/index.html')}] + [{'as': f, 'path': os.path.abspath(f'{A}/{f}')} for f in L], open(O + '/files.json', 'w'), indent=0)
