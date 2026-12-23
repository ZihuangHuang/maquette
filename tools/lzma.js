  // LZMA, as packed by tools/pack.py (lc 3, lp 0, pb 0): from the public specification
  function unlzma(src, size) {
    var out = new Uint8Array(size), o = 0, p = 5, range = 4294967295, code = 0, P = new Uint16Array(7990), i; for (i = 0; i < P.length; i++) P[i] = 1024; for (i = 1; i < 5; i++) code = code * 256 + src[i];
    var MATCH = 0, REP = 12, G0 = 24, G1 = 36, G2 = 48, LONG = 60, SLOT = 72, DIST = 328, ALIGN = 444, LEN = 460, RLEN = 1220, LIT = 1846, st = 0, r0 = 0, r1 = 0, r2 = 0, r3 = 0, len, s, c, m, d, k, b, n;
    function bit(q) { var v = P[q], z = (range >>> 11) * v, x; if (code < z) { range = z; P[q] = v + (2048 - v >>> 5); x = 0; } else { range -= z; code -= z; P[q] = v - (v >>> 5); x = 1; } if (range < 16777216) { range *= 256; code = code * 256 + src[p++]; } return x; }
    function tree(q, bits) { var m = 1; for (var i = bits; i--;) m = m << 1 | bit(q + m); return m - (1 << bits); }
    function rev(q, bits) { var m = 1, s = 0; for (var i = 0; i < bits; i++) { var b = bit(q + m); m = m << 1 | b; s |= b << i; } return s; }
    function length(q) { return bit(q) ? bit(q + 1) ? 16 + tree(q + 18, 8) : 8 + tree(q + 10, 3) : tree(q + 2, 3); }
    while (o < size) {
      if (!bit(MATCH + st)) { c = LIT + 768 * (o ? out[o - 1] >>> 5 : 0); s = 1; if (st > 6) { m = out[o - r0 - 1]; while (s < 256) { b = m >>> 7 & 1; m <<= 1; n = bit(c + (1 + b << 8) + s); s = s << 1 | n; if (b !== n) break; } } while (s < 256) s = s << 1 | bit(c + s); out[o++] = s; st = st < 4 ? 0 : st < 10 ? st - 3 : st - 6; continue; }
      if (bit(REP + st)) {
        if (!bit(G0 + st)) { if (!bit(LONG + st)) { st = st < 7 ? 9 : 11; out[o] = out[o - r0 - 1]; o++; continue; } }
        else { if (!bit(G1 + st)) d = r1; else { if (!bit(G2 + st)) d = r2; else { d = r3; r3 = r2; } r2 = r1; } r1 = r0; r0 = d; }
        len = length(RLEN); st = st < 7 ? 8 : 11;
      } else {
        r3 = r2; r2 = r1; r1 = r0; len = length(LEN); st = st < 7 ? 7 : 10; s = tree(SLOT + (len > 3 ? 3 : len) * 64, 6);
        if (s < 4) r0 = s; else { n = (s >> 1) - 1; r0 = (2 | s & 1) << n >>> 0; if (s < 14) r0 += rev(DIST + r0 - s - 1 + 1, n); else { k = 0; for (i = n - 4; i--;) { range = range >>> 1; if (code >= range) { code -= range; k = k * 2 + 1; } else k *= 2; if (range < 16777216) { range *= 256; code = code * 256 + src[p++]; } } r0 = (r0 + k * 16 + rev(ALIGN, 4)) >>> 0; } }
        if (r0 === 4294967295) break;
      }
      len += 2; if (r0 >= o) throw new Error('damaged'); k = o - r0 - 1; while (len-- && o < size) out[o++] = out[k++];
    }
    return out;
  }
