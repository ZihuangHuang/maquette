"""quick.py: writes the four small WebAssembly routines that eye.js uses for its heavy sums, and prints them as text.
   mix4  out += a*wa + b*wb + c*wc + d*wd     row9  one line of a 3 x 3 filter     cut  nothing below zero     add  out += a
   All work on four numbers at a time; lengths are in multiples of eight."""
import base64
def u(n):
    o = b''
    while True:
        b = n & 127; n >>= 7
        if n: o += bytes([b | 128])
        else: return o + bytes([b])
def s(n):
    o = b''
    while True:
        b = n & 127; n >>= 7
        if n == 0 and not b & 64 or n == -1 and b & 64: return o + bytes([b])
        o += bytes([b | 128])
I32, F32, V = b'\x7f', b'\x7d', b'\x7b'
get = lambda i: b'\x20' + u(i); put = lambda i: b'\x21' + u(i); tee = lambda i: b'\x22' + u(i); num = lambda n: b'\x41' + s(n); plus = b'\x6a'; minus = b'\x6b'
load = lambda o=0: b'\xfd\x00\x02' + u(o); store = lambda o=0: b'\xfd\x0b\x02' + u(o); many = b'\xfd\x13'; spread = lambda o=0: b'\xfd\x09\x02' + u(o); vadd = b'\xfd\xe4\x01'; vmul = b'\xfd\xe6\x01'; vmax = b'\xfd\xe9\x01'; none = b'\xfd\x0c' + bytes(16)
step = lambda i, n: get(i) + num(n) + plus + put(i)
def loop(body, n, by): return b'\x03\x40' + body + get(n) + num(by) + minus + tee(n) + num(0) + b'\x4a' + b'\x0d\x00' + b'\x0b'
# mix4(out, a, b, c, d, n, wa, wb, wc, wd)
m = b''.join(get(6 + i) + many + put(10 + i) for i in range(4)); b = b''
for o in (0, 16): b += get(0) + get(0) + load(o) + b''.join(get(1 + i) + load(o) + get(10 + i) + vmul + vadd for i in range(4)) + store(o)
mix4 = m + loop(b + b''.join(step(i, 32) for i in range(5)), 5, 8)
# row9(out, A, B, C, n, d, K): d is how far apart the columns are, in bytes
m = b''.join(get(6) + spread(4 * i) + put(7 + i) for i in range(9)); b = get(0)
for r in range(3):
    for c in range(3): b += get(1 + r) + (get(5) + (minus if c == 0 else plus) if c != 1 else b'') + load() + get(7 + r * 3 + c) + vmul + (vadd if r or c else b'')
row9 = m + loop(b + store() + b''.join(step(i, 16) for i in range(4)), 4, 4)
cut = loop(b''.join(get(0) + get(0) + load(o) + none + vmax + store(o) for o in (0, 16)) + step(0, 32), 1, 8)
add = loop(b''.join(get(0) + get(0) + load(o) + get(1) + load(o) + vadd + store(o) for o in (0, 16)) + step(0, 32) + step(1, 32), 2, 8)
sec = lambda i, b: bytes([i]) + u(len(b)) + b; vec = lambda L: u(len(L)) + b''.join(L); name = lambda t: u(len(t)) + t.encode(); typ = lambda a: b'\x60' + vec(a) + b'\x00'
fn = lambda extra, body: (lambda c: u(len(c)) + c)((u(1) + u(extra) + V if extra else u(0)) + body + b'\x0b')
W = b'\0asm\1\0\0\0' + sec(1, vec([typ([I32] * 6 + [F32] * 4), typ([I32] * 7), typ([I32] * 2), typ([I32] * 3)])) + sec(2, vec([name('e') + name('m') + b'\x02\x00\x01'])) + sec(3, vec([u(i) for i in range(4)])) + sec(7, vec([name(n) + b'\x00' + u(i) for i, n in enumerate(('mix4', 'row9', 'cut', 'add'))])) + sec(10, vec([fn(4, mix4), fn(9, row9), fn(0, cut), fn(0, add)]))
print(base64.b64encode(W).decode())
