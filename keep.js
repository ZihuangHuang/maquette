/* keep.js: a house as a file, to send, to move to another device and to keep safe. There is no server: a house lives on the device
   where it was made, so what matters here is that nothing on it is ever lost. Opening a file never replaces work that exists nowhere else. */
const Keep = (() => {
  Object.assign(Words.zh, {
    'Send this house': '发送这栋房子', 'A file that opens in Maquette': '一个文件，在 Maquette 里打开', 'PDF, picture or a house from Maquette': 'PDF、图片，或 Maquette 的房子文件', 'Back up all houses': '备份所有房子', 'One file with everything on this device': '一个文件，装下这台设备上的全部内容',
    'This house is only on this device.': '这栋房子只存在这台设备上。', 'One house is only on this device.': '有 1 栋房子只存在这台设备上。', '{n} houses are only on this device.': '有 {n} 栋房子只存在这台设备上。', 'Safari may delete it if you do not come back for a week.': '一周不打开，Safari 可能会把它删掉。', 'Safari may delete them if you do not come back for a week.': '一周不打开，Safari 可能会把它们删掉。',
    'Packing the house…': '正在打包房子…', 'Packing all houses…': '正在打包所有房子…', 'Opening the house…': '正在打开房子…', 'Your backup': '你的备份', 'Maquette backup': 'Maquette 备份', '“{title}” is packed in one file, {size}.': '“{title}”已经装进一个文件，{size}。', 'Everything on this device is packed in one file, {size}. Keep it somewhere safe, for example in your files or in a chat with yourself.': '这台设备上的全部内容已经装进一个文件，{size}。请放在安全的地方，比如“文件”里，或者发给自己。',
    'Whoever gets it opens Maquette and chooses “Open a drawing”.': '收到的人打开 Maquette，选“打开图纸”就能看。', 'Save the file': '保存文件', 'Copy as text': '复制成文字', 'Copied. Paste it into a chat or a note. In Maquette, paste the whole text under “Open choices someone sent”.': '已复制。粘贴到聊天或备忘录里。在 Maquette 里选“打开别人发来的选择”，把整段文字粘贴进去就能打开。', 'WeChat does not let a page save files. Copy the house as text instead: it holds everything except the picture of the drawing.': '微信里的网页不能保存文件。可以把房子复制成文字，除了原图纸的图片，其他内容都在。', 'WeChat does not let a page save files, and this one is too long to copy. Send your houses one by one instead.': '微信里的网页不能保存文件，这个又太长，不能复制成文字。请一栋一栋地发送。', 'This did not save here. Try one of these ways instead.': '这里没能保存。请换一种方式。',
    '“{title}”, a house from Maquette. Copy this whole message. In Maquette, open the menu, choose “Open choices someone sent” and paste it there.': '“{title}”，来自 Maquette 的房子。请复制整条消息，在 Maquette 的菜单里选“打开别人发来的选择”，粘贴进去。',
    'A house from Maquette. Open this file in Maquette under “Open a drawing”.': '这是一栋 Maquette 里的房子。请在 Maquette 里选“打开图纸”来打开这个文件。',
    'This file is damaged or incomplete. Ask for it to be sent again.': '这个文件损坏了，或者不完整。请对方再发一次。', 'There is no house from Maquette in this file.': '这个文件里没有 Maquette 的房子。', 'This file is too big to open here.': '这个文件太大，这里打不开。', 'This file was made by a newer Maquette. Reload this page, then open the file again.': '这个文件是用更新版本的 Maquette 做的。请重新打开这个页面，再打开文件。', 'The house in this file could not be built.': '这个文件里的房子没能搭建出来。',
    'You have this house already. It is the one you see.': '这栋房子这里已经有了，就是现在看到的这栋。', 'You already had this house, so both are kept': '这台设备上已经有这栋房子，两个都保留了', 'This is the one from the file. Yours is unchanged, under “Houses” in the menu.': '现在看到的是文件里的这栋。你原来的没有变，在菜单的“房子”里。', '{title}, from the file': '{title}（来自文件）',
    'Send the original drawing and earlier versions too': '原图纸和之前的版本也一起发送', 'This house is now as it is in the file': '这栋房子已经更新成文件里的样子', 'It looked different here before.': '这台设备上原来的样子不同。', 'Keep both': '两个都保留', '{title}, as it was here': '{title}（原来的）', 'Both are in the menu, under “Houses”.': '两个都在菜单的“房子”里。',
    'Your backup is open': '备份已打开', 'Everything in this backup was here already.': '备份里的内容这台设备上都有了。', 'One house came back.': '找回了 1 栋房子。', '{n} houses came back.': '找回了 {n} 栋房子。', 'One studio model came back.': '找回了 1 个工作室模型。', '{n} studio models came back.': '找回了 {n} 个工作室模型。', 'One was here already.': '有 1 个这里本来就有。', '{n} were here already.': '有 {n} 个这里本来就有。', 'One is newer on this device, so it was left as it is.': '有 1 个在这台设备上更新，所以没有改动。', '{n} are newer on this device, so they were left as they are.': '有 {n} 个在这台设备上更新，所以没有改动。', 'One had different changes here, so both are kept.': '有 1 个在两边有不同的改动，所以都保留了。', '{n} had different changes here, so both are kept.': '有 {n} 个在两边有不同的改动，所以都保留了。', 'One was damaged and could not be opened.': '有 1 个损坏了，打不开。', '{n} were damaged and could not be opened.': '有 {n} 个损坏了，打不开。', 'There is no room left on this device for everything in the backup.': '这台设备的空间不够，放不下备份里的全部内容。', 'Show my houses': '看看我的房子',
    'This house could not be found': '没有找到这栋房子', 'There is no house at this link, so here is another one.': '这个链接里没有房子，先看看这一栋。', 'The house could not be loaded': '房子没能加载出来', 'Check the connection and open the link again. Here is another house meanwhile.': '请检查网络，再打开一次链接。先看看这一栋。', 'This house could not be opened': '这栋房子打不开', 'The file behind this link is damaged, so here is another house.': '链接里的文件损坏了，先看看另一栋。',
  });
  const tr = Words.t, { el } = Viewer, SAFE = 'maquette.safe', ASKED = 'maquette.kept', wechat = () => /MicroMessenger/i.test(navigator.userAgent), touch = () => matchMedia('(pointer: coarse)').matches;
  const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = { send: '<path d="M10.500 5H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4"/><path d="M14.500 3.500H21V10M21 3.500l-9.500 9.500"/>', safe: '<path d="M4 9v10a1.500 1.500 0 0 0 1.500 1.500h13A1.500 1.500 0 0 0 20 19V9M3 4h18v5H3V4Z"/><path d="M12 11.500v5.500M9.400 14.600l2.600 2.600 2.600-2.600"/>' };
  // a line in the menu with a picture of its own
  const line = (item, d, ...a) => { const b = item('file', ...a); b.querySelector('span').innerHTML = icon(d); return b; };

  // ---------- what is safe ----------
  // For every house that is also in a file somewhere: how it was at that moment
  const safe = () => { try { const q = JSON.parse(localStorage.getItem(SAFE)); return q && typeof q === 'object' ? q : {}; } catch { return {}; } }, saved = L => { const q = safe(), here = new Set(Studio.pieces.map(p => p.id)); for (const k in q) if (!here.has(k)) delete q[k]; for (const p of L) q[p.id] = Parcel.mark(p); try { localStorage.setItem(SAFE, JSON.stringify(q)); } catch { } };
  const changed = p => p.ch || p.at || 0;
  // Called whenever a house is put on the shelf: remembers when something in it last changed, and the plans it has had
  function note(q, old) { try { const m = Parcel.mark(q), n = Choice.print(q.house.D); q.mark = m; q.ch = old && (old.mark || Parcel.mark(old)) === m ? changed(old) : q.at; q.prints = [n, ...(old?.prints || []).filter(v => v !== n)].slice(0, 12); } catch (e) { console.error(e); } hold(); }
  // The browser is asked once, without a question to the person, not to clear what is kept here. Firefox would ask them, so it is left alone
  let held = false; function hold() { if (held || !navigator.storage?.persist || /Firefox/.test(navigator.userAgent)) return; held = true; try { if (localStorage.getItem(ASKED)) return; Promise.resolve(navigator.storage.persisted?.()).then(y => y || navigator.storage.persist()).then(y => { if (y) localStorage.setItem(ASKED, '1'); }).catch(() => {}); } catch { } }
  // A house from a link becomes the visitor's own as soon as they change something
  function adopt(p) { if (!p.link || p.id || !p.linked) return; if (Parcel.mark({ house: Home.record(), title: p.title }) !== p.linked) { p.id = Begin.fresh(); Home.keep(); } }

  // ---------- making a file ----------
  const dataUrl = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(b); });
  // light: 1 leaves out pictures and earlier versions, 2 also the lines of the drawing
  async function wrap(p, light) { const { papers, mark, prints, ...q } = p; if (q.house) { const { given, quiet, link, linked, ...h } = q.house; if (light) { delete q.thumb; delete h.first; delete h.kept; if (light > 1) h.D = { ...h.D, floors: h.D.floors.map(({ ink, ...f }) => f) }; } q.house = h; } if (papers && !light) q.papers = await Promise.all(papers.map(async s => ({ k: s.k, pic: await dataUrl(s.b) }))); return JSON.stringify(q); }
  async function zip(parts) { const b = new Blob(parts, { type: 'application/json' }); if (typeof CompressionStream === 'undefined') return b; try { return await new Response(b.stream().pipeThrough(new CompressionStream('gzip'))).blob(); } catch (e) { console.error(e); return b; } }
  const file = async (L, all, light) => { const out = [`{"maquette":1,${all ? '"all":true,' : ''}"at":${Date.now()},"pieces":[`]; for (let i = 0; i < L.length; i++) out.push((i ? ',' : '') + await wrap(L[i], light)); out.push(']}'); return new Blob([await zip(out)], { type: 'application/octet-stream' }); };
  const size = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + '\u00a0KB' : (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + '\u00a0MB';
  const LONG = 15000; // what a chat takes in one message, roughly
  const text = async b => 'MQH1.' + Parcel.letters(new Uint8Array(await b.arrayBuffer())) + '.';

  async function send() {
    App.save(); const p = Studio.pieces.find(q => q.id === Home.state?.id); if (!p?.house) return; Home.say('Packing the house…', 1); await new Promise(r => setTimeout(r, 40));
    const more = !!(p.papers?.length || p.house.first || p.house.kept?.length);
    try { const b = await file([p], false, more ? 1 : 0); Home.say(''); const o = { name: App.slug() + '.maquette', b, L: [p], title: tr('Send this house'), what: () => tr('“{title}” is packed in one file, {size}.', { title: p.title || tr('Untitled'), size: size(o.b.size) }), more: tr('Whoever gets it opens Maquette and chooses “Open a drawing”.'), light: k => file([p], false, k), full: more ? all => file([p], false, all ? 0 : 1) : null }; await over(o); } catch (e) { failed(e); }
  }
  async function backup() {
    App.save(); Home.say('Packing all houses…', 1); await new Promise(r => setTimeout(r, 40));
    try { const kept = await Studio.shelf.all().catch(() => []), L = [...Studio.pieces, ...kept.filter(p => !Studio.pieces.some(q => q.id === p.id))], b = await file(L, true), d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-'); Home.say(''); await over({ name: `${tr('Maquette backup')} ${day}.maquette`.replace(/ /g, '-'), b, L, title: tr('Your backup'), what: () => tr('Everything on this device is packed in one file, {size}. Keep it somewhere safe, for example in your files or in a chat with yourself.', { size: size(b.size) }) }); } catch (e) { failed(e); }
  }
  const failed = e => { console.error(e); Home.say('That did not work. Reload the page and try again.'); setTimeout(() => Home.say(''), 4200); };
  // On a computer the file is simply saved. A phone gets every way that works there: sending it on, saving it, or taking it along as text.
  // o.full: makes the file again with or without the drawing and the earlier versions. They stay here unless the person wants them to go along
  async function over(o) {
    const own = e => /^(Not saved|A save)/.test(e.message), OTHER = 'This did not save here. Try one of these ways instead.', pc = !touch(), brisk = t => { Home.say(t); setTimeout(() => Home.say(''), 4200); };
    if (pc && !o.full && !o.trouble) { try { await Studio.hand(o.name, o.b); saved(o.L); brisk('Saved.'); return; } catch (e) { console.error(e); if (own(e)) { brisk(e.message); return; } o.trouble = tr(OTHER); } }
    const can = f => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } }, desk = pc && !o.trouble;
    // where only well-known kinds of file may be sent on, it travels as a plain text file
    const pack = async () => { if (desk) return null; const f = new File([o.b], o.name, { type: 'application/octet-stream' }); if (can(f)) return f; const t = new File([tr('A house from Maquette. Open this file in Maquette under “Open a drawing”.') + '\n\n' + await text(o.b)], o.name + '.txt', { type: 'text/plain' }); return can(t) ? t : null; };
    let f = await pack(), brief = ''; if (!f && !desk && o.light) { brief = await text(await o.light(1)); if (brief.length > LONG) brief = await text(await o.light(2)); if (brief.length > LONG * 4) brief = ''; } const shut = !desk && wechat() && !f, what = el('p', { text: o.trouble || o.what() }), tell = el('p', { class: 'c-tell', role: 'status' }), done = () => saved(o.L);
    const tick = o.full && (f || desk) ? el('input', { type: 'checkbox', onchange: async () => { tick.disabled = true; tell.textContent = ''; try { o.b = await o.full(tick.checked); f = await pack(); what.textContent = o.what(); } catch (e) { console.error(e); tick.checked = !tick.checked; } tick.disabled = false; } }) : null;
    const b = (t, main, go) => el('button', { type: 'button', class: main ? 'btn main' : 'btn', text: tr(t), onclick: () => { if (!tick?.disabled) go(); } }), d = Choice.box(o.title, shut ? null : what, shut ? el('p', { text: tr(brief ? 'WeChat does not let a page save files. Copy the house as text instead: it holds everything except the picture of the drawing.' : 'WeChat does not let a page save files, and this one is too long to copy. Send your houses one by one instead.') }) : o.more ? el('p', { class: 'c-soft', text: o.more }) : null, tick ? el('label', { class: 'c-tick' }, tick, el('span', { text: tr('Send the original drawing and earlier versions too') })) : null, tell,
      el('div', { class: 'c-do' }, f ? b('Send it', true, () => navigator.share({ files: [f], title: o.name }).then(() => { done(); d.close(); }).catch(e => { if (e.name !== 'AbortError') { console.error(e); tell.textContent = tr(OTHER); } })) : null,
        brief && (shut || o.trouble) ? b('Copy as text', shut, async () => { if (await Choice.copy(tr('“{title}”, a house from Maquette. Copy this whole message. In Maquette, open the menu, choose “Open choices someone sent” and paste it there.', { title: o.L[0].title || tr('Untitled') }) + '\n\n' + brief)) { done(); tell.textContent = tr('Copied. Paste it into a chat or a note. In Maquette, paste the whole text under “Open choices someone sent”.'); } }) : null,
        shut || o.trouble ? null : b('Save the file', !f, async () => { try { await Studio.hand(o.name, o.b); done(); if (desk) { d.close(); brisk('Saved.'); } else tell.textContent = tr('Saved.'); } catch (e) { console.error(e); if (desk && !own(e)) { o.trouble = tr(OTHER); d.close(); over(o); } else tell.textContent = tr(own(e) ? e.message : OTHER); } }), b('Close', false, () => d.close())));
  }

  // ---------- opening one ----------
  const takes = (name, type) => /\.(maquette|html?|json|txt|gz)\b/i.test(name) || /^(text\/(html|plain)|application\/(json|gzip|x-gzip))$/.test(type) || !type && !/\.[a-z0-9]{2,5}$/i.test(name);
  const WHY = { damaged: 'This file is damaged or incomplete. Ask for it to be sent again.', strange: 'There is no house from Maquette in this file.', big: 'This file is too big to open here.', newer: 'This file was made by a newer Maquette. Reload this page, then open the file again.' };
  const trouble = k => { const d = Choice.box('', el('p', { class: 'c-big', text: tr(k) }), el('div', { class: 'c-do' }, el('button', { type: 'button', class: 'btn main', text: tr('Choose another file'), onclick: () => { d.close(); App.pick('f'); } }), el('button', { type: 'button', class: 'btn', text: tr('Close'), onclick: () => d.close() }))); };
  async function open(f) { Home.say('Opening the house…', 1); let r; try { r = await Parcel.read(new Uint8Array(await Plans.bytes(f))); } catch (e) { console.error(e); Home.say(''); trouble(WHY[e.parcel] || Studio.why(e) || WHY.damaged); return false; } Home.say(''); await accept(r); return true; }
  async function accept(r) { if (App.at === 'house') App.save(); if (r.all || r.pieces.length > 1) return restore(r); const p = r.pieces[0]; return p.house ? one(p) : model(p); }
  // a file may leave out what is still here: the drawing, the plan as it was first read, earlier versions. Then it cannot take the place of what is here
  const whole = (p, old) => [q => q.papers?.length, q => q.house?.first, q => q.house?.kept?.length].every(f => !f(old) || f(p));
  // what is on this device already, and what may happen to it. Something that is also in a file and has not changed since can be brought up to date.
  // The name does not count: a house that was put beside another one has the same content under a longer name
  function meet(p) {
    const mark = Parcel.mark(p), L = Studio.pieces, twin = L.find(q => q.id === p.id && Parcel.mark(q) === mark) || p.house && L.find(q => q.house && Parcel.mark({ house: q.house, title: p.title }) === mark); if (twin) return { have: twin }; const old = p.id && L.find(q => q.id === p.id); if (!old) return { fresh: true };
    if (whole(p, old) && changed(p) >= changed(old) && safe()[old.id] === Parcel.mark(old)) return { old, renew: true }; return { old, newer: changed(old) > changed(p) };
  }
  const title = (p, form = '{title}, from the file') => { let t = tr(form, { title: p.title || tr('Untitled') }), n = 2; const has = t => Studio.pieces.some(q => q.title === t), t0 = t; while (has(t)) t = `${t0} ${n++}`; return t; };
  const apart = (p, form) => { const t = title(p, form); return { ...p, id: Begin.fresh(), title: t, ...(p.house && { house: { ...p.house, title: t } }) }; };
  const put = async p => { Studio.pieces = [p, ...Studio.pieces.filter(q => q.id !== p.id)].sort((a, b) => b.at - a.at); await Studio.shelf.put(p); };
  const given = h => structuredClone({ style: h.style, mine: h.mine || null });
  async function one(p) {
    const m = meet(p); if (m.have) { if (App.at === 'house' && Home.house && Home.state?.id === m.have.id) { Home.say('You have this house already. It is the one you see.'); setTimeout(() => Home.say(''), 4200); return; } await App.house({ ...structuredClone(m.have.house), id: m.have.id, title: m.have.title }); return; } const both = !m.fresh && !m.renew; if (both) p = apart(p); else if (!p.id) p.id = Begin.fresh();
    const up = App.house({ ...structuredClone(p.house), id: p.id, title: p.title, given: given(p.house) }, WHY2);
    if (both) Home.note({ t: () => tr('You already had this house, so both are kept'), d: () => tr('This is the one from the file. Yours is unchanged, under “Houses” in the menu.'), b: [['Close']] });
    if (m.renew) Home.note({ t: () => tr('This house is now as it is in the file'), d: () => tr('It looked different here before.'), b: [['Looks right'], ['Keep both', () => put(apart(m.old, '{title}, as it was here')).then(() => { Home.say('Both are in the menu, under “Houses”.'); setTimeout(() => Home.say(''), 4200); }).catch(failed)]] });
    await up; if (Home.state?.id !== p.id || !Home.house) return; const now = Studio.pieces.find(q => q.id === p.id), q = { ...p, at: Date.now(), thumb: now && now !== m.old && now.thumb || p.thumb }; q.house.given = given(p.house); note(q, p); await put(q).catch(console.error); saved([q]);
  }
  const WHY2 = 'The house in this file could not be built.';
  async function model(p) { const m = meet(p); if (m.have) p = m.have; else { if (!m.fresh && !m.renew) p = apart(p); else if (!p.id) p.id = Begin.fresh(); await put(p).catch(console.error); saved([p]); } await App.studio(() => Studio.piece(p)); }
  async function restore(r) {
    const n = { house: 0, model: 0, have: 0, newer: 0, both: 0, bad: r.bad, full: 0 }, was = Home.state?.id, good = []; let again = null;
    for (let p of r.pieces) { const m = meet(p); if (m.have) { n.have++; good.push(m.have); continue; } if (m.newer) { n.newer++; continue; } if (m.old && !m.renew) { p = apart(p); n.both++; } else n[p.house ? 'house' : 'model']++; if (!p.id) p.id = Begin.fresh(); if (p.house) note(p, p); try { await put(p); good.push(p); if (p.id === was && p.house) again = p; } catch (e) { console.error(e); n.full++; } } saved(good);
    if (again && App.at === 'house') App.house({ ...structuredClone(again.house), id: again.id, title: again.title });
    const say = (k, a, b) => n[k] ? tr(n[k] === 1 ? a : b, { n: n[k] }) : '', L = [say('house', 'One house came back.', '{n} houses came back.'), say('model', 'One studio model came back.', '{n} studio models came back.'), say('both', 'One had different changes here, so both are kept.', '{n} had different changes here, so both are kept.'), say('newer', 'One is newer on this device, so it was left as it is.', '{n} are newer on this device, so they were left as they are.')].filter(Boolean); if (!L.length && !n.bad) L.push(tr('Everything in this backup was here already.')); else L.push(say('have', 'One was here already.', '{n} were here already.')); L.push(say('bad', 'One was damaged and could not be opened.', '{n} were damaged and could not be opened.'), n.full ? tr('There is no room left on this device for everything in the backup.') : '');
    const d = Choice.box(tr('Your backup is open'), el('ul', { class: 'c-plain' }, L.filter(Boolean).map(t => el('li', { text: t }))), el('div', { class: 'c-do' }, App.at === 'house' ? el('button', { type: 'button', class: 'btn main', text: tr('Show my houses'), onclick: () => { d.close(); Home.menu(); } }) : null, el('button', { type: 'button', class: 'btn', text: tr('Close'), onclick: () => d.close() })));
  }
  // a house or somebody's choices, pasted as text anywhere on the page
  function pasted(e) { if (e.target?.closest?.('input,textarea,select,[contenteditable],dialog')) return; const t = e.clipboardData?.getData('text/plain') || ''; if (Parcel.TEXT.test(t)) { e.preventDefault(); letter(t); } else if (Choice.holds(t)) { e.preventDefault(); Choice.receive(t); } }
  const letter = t => open(new File([t.match(Parcel.TEXT)[0]], 'house.txt', { type: 'text/plain' }));

  const sorry = k => { const [t, d] = { gone: ['This house could not be found', 'There is no house at this link, so here is another one.'], net: ['The house could not be loaded', 'Check the connection and open the link again. Here is another house meanwhile.'], bad: ['This house could not be opened', 'The file behind this link is damaged, so here is another house.'] }[k]; Home.note({ t: () => tr(t), d: () => tr(d), b: [['Close']] }); };

  // ---------- the menu ----------
  // Safari on an iPhone clears a site that is not visited for a week, unless it stands on the home screen
  const fleeting = () => { const u = navigator.userAgent; return (/iP(hone|ad|od)/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1) && /Safari\//.test(u) && !/CriOS|FxiOS|EdgiOS|MicroMessenger|GSA\//.test(u) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches; };
  function menu(item, P) {
    Choice.css(); const L = Studio.pieces, S = safe(), alone = L.filter(p => p.house && !S[p.id]), n = alone.length, why = n ? [tr(n > 1 ? '{n} houses are only on this device.' : alone[0].id === P?.id ? 'This house is only on this device.' : 'One house is only on this device.', { n }), fleeting() ? tr(n > 1 ? 'Safari may delete them if you do not come back for a week.' : 'Safari may delete it if you do not come back for a week.') : ''].filter(Boolean).join(Words.lang === 'zh' ? '' : ' ') : 'One file with everything on this device';
    return L.length ? line(item, ICON.safe, 'Back up all houses', why, backup) : null;
  }
  const sending = (item, P) => P?.id && !P.sample && Studio.pieces.some(p => p.id === P.id) ? line(item, ICON.send, 'Send this house', 'A file that opens in Maquette', send) : null;
  return { menu, sending, note, adopt, takes, open, pasted, letter, sorry, send, backup, file, line, changed, accept };
})();
