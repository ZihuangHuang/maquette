// squeeze.js: takes comments and spare spaces out of scripts and styles, and nothing else. node --expose-internals tools/squeeze.js in out …
const fs = require('fs'), acorn = require('internal/deps/acorn/acorn/dist/acorn'), A = process.argv.slice(2);
const js = src => {
  const T = []; acorn.parse(src, { ecmaVersion: 'latest', onToken: T }); let o = (src.match(/^\/\*[^]*?licen[^]*?\*\//i) || [''])[0], was = null; if (o) o += '\n';
  for (const t of T) { if (t.type.label === 'eof') break; const s = src.slice(t.start, t.end); if (was) { const gap = src.slice(was.end, t.start), inside = t.type.label === 'template' || was.type.label === 'template' || was.type.label === '`' && t.type.label === '`'; if (inside) o += gap; else if (gap) { const a = o[o.length - 1], b = s[0], l = was.type.label, word = /[\w$\u0080-\uffff\\]/; if (/\n/.test(gap) && !/^[{(\[,;]$|^=>$|^[=?:]$/.test(l) && !was.type.beforeExpr && !/^[)\]},;:.?]$/.test(b)) o += '\n'; else if (word.test(a) && word.test(b) || /[+-]/.test(a) && a === b || a === '/' || b === '/' && /[/*]/.test(a) || /\d/.test(a) && b === '.') o += ' '; } } o += s; was = t; }
  return o + '\n'; };
const css = src => src.replace(/\/\*[^]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n{2,}/g, '\n').trim() + '\n';
for (let i = 0; i < A.length; i += 2) { const s = fs.readFileSync(A[i], 'utf8'), t = /\.js$/.test(A[i]) ? js(s) : /\.css$/.test(A[i]) ? css(s) : s; if (/\.js$/.test(A[i])) acorn.parse(t, { ecmaVersion: 'latest' }); fs.writeFileSync(A[i + 1], t); }
