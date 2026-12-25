#!/usr/bin/env python3
"""Makes what goes online: index.html with the start code in it, the app's files packed into small pieces in packs/, version.json
and the number in sw.js. page.html is the same app with its files side by side, for working on it. Run: python3 tools/pack.py 15"""
import base64, hashlib, io, json, lzma, os, re, subprocess, sys, tempfile, time, zlib
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); os.chdir(ROOT)
read = lambda f: open(f, encoding='utf-8').read()
BIT = 30000
# when: 1 before the first picture; 3 before it on a computer, later on a phone; 2 once the first picture stands. LATE comes after all of those
PACKS = [('engine', 1, ['vendor/three-core.js']),
         ('page', 1, ['body.html', 'style.css', 'home.css', 'compat.js', 'words.js', 'care.js', 'trace.js', 'viewer.js', 'cad.js', 'fit.js', 'form.js', 'styles.js', 'thumb.js', 'mine.js', 'ids.js', 'hang.js', 'scene.js', 'house.js', 'front.js', 'joiner.js', 'rooms.js', 'garden.js', 'dress.js', 'mend.js', 'works.js', 'skin.js', 'dawn.js', 'place.js', 'turf.js', 'sun.js', 'walk.js', 'swap.js', 'versus.js', 'roam.js', 'home.js', 'homes.js', 'begin.js']),
         ('rays', 3, ['rays.js']),
         ('sets', 2, ['sets.js']),
         ('more', 2, ['words-more.js', 'vendor/three-more.js', 'thumbs.js', 'places.js', 'paint.js', 'scan.js', 'art.js', 'paper.js', 'engine.js', 'pad.js', 'plans.js', 'edit.js', 'reader.js', 'choice.js', 'leaf.js', 'film.js', 'about.js', 'cities.js', 'sunhours.js', 'sunlight.js', 'keep.js', 'samples.js', 'studio.js', 'app.js']),
         ('eyes', 2, ['eyes.js', 'glyphs.js', 'eye.js', 'sight.js'])]
LATE = {'eyes'}
LZ = [{'id': lzma.FILTER_LZMA1, 'dict_size': 1 << 22, 'lc': 3, 'lp': 0, 'pb': 0, 'nice_len': 273, 'mf': lzma.MF_BT4, 'depth': 1000, 'mode': lzma.MODE_NORMAL}]

def thumb(k):
    im = Image.open(f'styles/{k}.jpg').convert('RGB').resize((132, 99), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=66, method=6); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

# words that no part of the first picture uses travel with the parts that do
def words(first):
    js = "const fs=require('fs'),vm=require('vm'),c={navigator:{languages:['en']},document:{documentElement:{},querySelectorAll:()=>[]},localStorage:{getItem(){}}};vm.createContext(c);vm.runInContext(fs.readFileSync('words.js','utf8')+';globalThis.Z=JSON.stringify(Words.zh)',c);process.stdout.write(c.Z)"
    Z = json.loads(subprocess.run(['node', '-e', js], check=True, capture_output=True, text=True).stdout); is_in = lambda k, t: k in t or k.replace("'", "\\'") in t; late = [f for _, w, L in PACKS if w != 1 for f in L if f.endswith('.js') and os.path.exists(f)]; after = '\n'.join(read(f) for f in late)
    B = {k: v for k, v in Z.items() if not is_in(k, first) and is_in(k, after)}; A = {k: v for k, v in Z.items() if k not in B}; s = read('words.js'); m = re.search(r'  const ZH = \{\n.*?\n  \};\n', s, re.S); assert m and len(A) + len(B) == len(Z); print('words', len(A), 'at first,', len(B), 'later')
    line = lambda D: json.dumps(D, ensure_ascii=False, separators=(',', ':')); return s[:m.start()] + '  const ZH = ' + line(A) + ';\n' + s[m.end():], 'Object.assign(Words.zh,' + line(B) + ');Words.page();\n'

def texts():
    page = read('page.html'); body = re.search(r'<body>\n(.*?)\n<script>', page, re.S)[1]; body = re.sub(r'<div class="first".*?</svg></div>\n', '', body, flags=re.S)
    keys = re.findall(r"\{ key: '([a-z]+)'", read('styles.js')); assert len(keys) == 12, keys; T = {'body.html': body, 'thumb.js': 'Styles.thumbs=' + json.dumps({'quiet': thumb('quiet')}) + ';\n', 'thumbs.js': 'Object.assign(Styles.thumbs,' + json.dumps({k: thumb(k) for k in keys if k != 'quiet'}) + ');Home.shown&&Home.chrome();\n'}
    listed = re.findall(r'<script src="([^"]+)"></script>', page); packed = [f for _, _, L in PACKS for f in L]; miss = [f for f in listed if f not in packed and f != 'logo.js']; assert not miss, miss
    order = [f for f in packed if f in listed]
    with tempfile.TemporaryDirectory() as tmp:
        A = []; own = [f for f in packed if f not in T and f != 'words-more.js']; one, T['words-more.js'] = words('\n'.join([body] + [read(f) for _, w, L in PACKS if w != 2 for f in L if f not in T and f != 'words.js'])); open(f'{tmp}/words.js', 'w', encoding='utf-8').write(one)
        for i, f in enumerate(own): A += [f'{tmp}/words.js' if f == 'words.js' else f, f'{tmp}/{i}']
        subprocess.run(['node', '--expose-internals', 'tools/squeeze.js', *A], check=True)
        for i, f in enumerate(own): T[f] = read(f'{tmp}/{i}')
    return T

def main():
    number = sys.argv[1]; T = texts(); old = json.load(open('version.json')) if os.path.exists('version.json') else None; os.makedirs('packs', exist_ok=True); out = []; total = {1: 0, 2: 0, 3: 0}
    for k, when, L in PACKS:
        parts = [T[f].encode() for f in L]; raw = json.dumps([[f, len(p)] for f, p in zip(L, parts)], separators=(',', ':')).encode() + b'\n' + b''.join(parts); z = lzma.compress(raw, format=lzma.FORMAT_RAW, filters=LZ); n = max(1, round(len(z) / BIT)); step = -(-len(z) // n); bits = []
        for i in range(0, len(z), step):
            b = z[i:i + step]; name = hashlib.sha256(b).hexdigest()[:12]; open(f'packs/{name}', 'wb').write(b); bits.append([name, len(b)])
        out.append({'k': k, 'when': when, 'size': len(raw), 'sum': zlib.adler32(raw), 'bits': bits, **({'late': 1} if k in LATE else {})}); total[when] += len(z); print(f'{k:8} {len(raw):8} -> {len(z):7} in {len(bits)}')
    SET = {'v': 'maquette-' + number, 'n': int(time.time() // 60), 'packs': out}
    if old and old['packs'] == out: SET = old; print('nothing in the packs has changed')
    json.dump(SET, open('version.json', 'w'), separators=(',', ':'))
    # what the version before needs stays, for pages that are still open or kept somewhere
    use = {b[0] for s in (SET, old or SET, *([json.loads(q) for q in [read('packs/before.json')]] if os.path.exists('packs/before.json') else [])) for p in s['packs'] for b in p['bits']}
    if old and old['n'] != SET['n']: json.dump(old, open('packs/before.json', 'w'), separators=(',', ':'))
    for f in os.listdir('packs'):
        if f not in use and f != 'before.json': os.remove('packs/' + f)
    plan = subprocess.run(['node', 'tools/first-plan.js'], check=True, capture_output=True, text=True).stdout.strip(); start = read('tools/start.js').replace('/*SET*/null', json.dumps(SET, separators=(',', ':'))).replace('/*PLAN*/null', plan).replace('  /*LZMA*/\n', read('tools/lzma.js'))
    with tempfile.TemporaryDirectory() as tmp: open(tmp + '/a.js', 'w', encoding='utf-8').write(start); subprocess.run(['node', '--expose-internals', 'tools/squeeze.js', tmp + '/a.js', tmp + '/b.js'], check=True); start = read(tmp + '/b.js')
    head = read('tools/start.html'); html = head.replace('/*START*/\n', start.replace('</script', '<\\/script')); open('index.html', 'w', encoding='utf-8').write(html)
    sw = read('sw.js'); open('sw.js', 'w', encoding='utf-8').write(re.sub(r"SHELF = 'maquette-[^']*'", f"SHELF = 'maquette-{number}'", sw))
    print('page', len(html.encode()), 'sent as', len(zlib.compress(html.encode(), 9)), '| before the first picture', total[1], 'on a phone,', total[1] + total[3], 'on a computer | later', total[2])

if __name__ == '__main__': main()
