/* load.js: puts files of the app into a room of their own, for checks in plain Node */
const fs = require('fs'), vm = require('vm'), path = require('path');
module.exports = (files, names, extra = {}) => { const c = vm.createContext({ console, Intl, performance, Words: { zh: {}, t: t => t, on() {} }, ...extra }); vm.runInContext(files.map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n') + `\n;globalThis.OUT = { ${names.join(', ')} };`, c); return c.OUT; };
