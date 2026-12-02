/* Teacher site — reads lectures/PDFs from the teacher's published Google Sheet.
   SECURITY: every cell is treated as untrusted text. Nothing from the Sheet is ever put into innerHTML;
   links are rebuilt only from validated YouTube / Drive IDs; social links must be https on an allow-listed domain. */
(function () {
  'use strict';
  var S = window.SITE || {};
  var $ = function (id) { return document.getElementById(id); };
  var YT = /^[A-Za-z0-9_-]{11}$/, DR = /^[A-Za-z0-9_-]{20,90}$/;
  var PUB = /^2PACX-[A-Za-z0-9_-]{20,250}$/, GID = /^\d{1,12}$/;
  var MAX_ROWS = 1500, CACHE_KEY = 'site-csv-v1';
  var HOSTS = {
    youtube: ['youtube.com', 'youtu.be'], telegram: ['t.me', 'telegram.me'], instagram: ['instagram.com'],
    whatsapp: ['wa.me', 'whatsapp.com'], x: ['x.com', 'twitter.com'], facebook: ['facebook.com', 'fb.com'], linkedin: ['linkedin.com']
  };
  var LABEL = { youtube: 'YouTube', telegram: 'Telegram', instagram: 'Instagram', whatsapp: 'WhatsApp', x: 'X', facebook: 'Facebook', linkedin: 'LinkedIn' };

  /* ---------- helpers ---------- */
  function clean(s, n) {   // strips control + bidi-override characters, collapses whitespace, caps length
    return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  }
  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function okHost(host, list) { host = host.toLowerCase(); return list.some(function (d) { return host === d || host.slice(-d.length - 1) === '.' + d; }); }
  function safeLink(kind, v) {
    try { var u = new URL(String(v)); if (u.protocol !== 'https:' || u.username || u.password) return ''; return okHost(u.hostname, HOSTS[kind] || []) ? u.href : ''; } catch (e) { return ''; }
  }
  function ytId(v) {
    v = clean(v, 200); if (YT.test(v)) return v;
    var u; try { u = new URL(v); } catch (e) { return ''; }
    if (u.protocol !== 'https:') return '';
    var host = u.hostname.toLowerCase().replace(/^www\.|^m\./, ''), id = '', m;
    if (host === 'youtu.be') id = u.pathname.split('/')[1] || '';
    else if (host === 'youtube.com' || host === 'music.youtube.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
      else if ((m = u.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/))) id = m[2];
    }
    return YT.test(id) ? id : '';
  }
  function driveId(v) {
    v = clean(v, 300); if (DR.test(v)) return v;
    var u; try { u = new URL(v); } catch (e) { return ''; }
    if (u.protocol !== 'https:' || u.hostname.toLowerCase() !== 'drive.google.com') return '';
    var m = u.pathname.match(/^\/file\/d\/([^/?#]+)/), id = m ? m[1] : (u.searchParams.get('id') || '');
    return DR.test(id) ? id : '';
  }
  function parseCSV(t) {
    var rows = [], r = [], f = '', q = false, i, c;
    for (i = 0; i < t.length; i++) {
      c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { r.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; r.push(f); rows.push(r); r = []; f = ''; if (rows.length > MAX_ROWS + 1) break; }
      else f += c;
    }
    if (f !== '' || r.length) { r.push(f); rows.push(r); }
    return rows;
  }
  function build(csv) {
    var rows = parseCSV(csv);
    if (!rows.length) return { lec: [], pdf: [] };
    var head = rows[0].map(function (x) { return clean(x, 40).toLowerCase().replace(/^\ufeff/, ''); });
    var iT = head.indexOf('type'), iTi = head.indexOf('title'), iL = head.indexOf('link'), iS = head.indexOf('subject'), iD = head.indexOf('description'), iSh = head.indexOf('show');
    if (iT < 0 || iTi < 0 || iL < 0) return { error: 'columns' };
    var lec = [], pdf = [];
    rows.slice(1, MAX_ROWS + 1).forEach(function (r) {
      var title = clean(r[iTi], 140); if (!title) return;
      var show = iSh < 0 ? 'yes' : clean(r[iSh], 6).toLowerCase();
      if (show === 'no' || show === 'n' || show === 'false' || show === '0') return;
      var type = clean(r[iT], 12).toLowerCase(), sub = iS < 0 ? '' : clean(r[iS], 40), desc = iD < 0 ? '' : clean(r[iD], 300), id;
      if (type === 'lecture' || type === 'video') { id = ytId(r[iL]); if (id) lec.push({ title: title, sub: sub, desc: desc, id: id, n: lec.length }); }
      else if (type === 'pdf' || type === 'notes' || type === 'material') { id = driveId(r[iL]); if (id) pdf.push({ title: title, sub: sub, desc: desc, id: id, n: pdf.length }); }
    });
    return { lec: lec, pdf: pdf };
  }

  /* ---------- static content from config ---------- */
  var name = clean(S.name, 60) || 'My Classes', teacher = clean(S.teacher, 80);
  $('brand-name').textContent = name;
  $('hero-name').textContent = name;
  $('hero-tag').textContent = clean(S.tagline, 120);
  if (!S.tagline) $('hero-tag').hidden = true;
  var about = String(S.about || '').split(/\n+/).map(function (p) { return clean(p, 700); }).filter(Boolean).slice(0, 6);
  var aboutBox = $('about-text');
  if (about.length) about.forEach(function (p) { aboutBox.appendChild(h('p', '', p)); });
  else $('about').hidden = true;
  if (teacher) $('about-by').textContent = '— ' + teacher; else $('about-by').hidden = true;
  $('foot-text').textContent = '© ' + (parseInt(S.year, 10) || new Date().getFullYear()) + ' ' + name;
  if (S.showCredit === true) {
    var a = h('a', '', 'Made with Emerging Sciences'); a.href = 'https://emerging-sciences.github.io/emergingsciences.github.io/'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    $('foot-credit').appendChild(a);
  }
  var links = S.links || {}, ul = $('hero-links');
  Object.keys(HOSTS).forEach(function (k) {
    var href = safeLink(k, links[k]); if (!href) return;
    var li = h('li'), a2 = h('a', '', LABEL[k]); a2.href = href; a2.target = '_blank'; a2.rel = 'noopener noreferrer'; li.appendChild(a2); ul.appendChild(li);
  });
  if (/^[^\s@<>"']{1,64}@[^\s@<>"']{1,200}\.[A-Za-z]{2,}$/.test(String(S.email || ''))) {
    var li2 = h('li'), a3 = h('a', '', 'Email'); a3.href = 'mailto:' + S.email; li2.appendChild(a3); ul.appendChild(li2);
  }
  $('theme-btn').addEventListener('click', function () { window.SiteBoot && window.SiteBoot.toggle(); });

  /* ---------- player ---------- */
  var dlg = $('player'), box = $('player-box'), lastBtn = null;
  function openPlayer(item, btn) {
    lastBtn = btn; $('player-title').textContent = item.title;
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + item.id + '?rel=0&playsinline=1';
    f.title = item.title; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
    box.replaceChildren(f);
    $('p-yt').href = 'https://www.youtube.com/watch?v=' + item.id;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  dlg.addEventListener('close', function () { box.replaceChildren(); if (lastBtn) lastBtn.focus(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  $('p-close').addEventListener('click', function () { dlg.close(); });

  /* ---------- render ---------- */
  var data = { lec: [], pdf: [] }, status = 'loading';
  function match(it, q, s) { return (!s || it.sub === s) && (!q || (it.title + ' ' + it.sub + ' ' + it.desc).toLowerCase().indexOf(q) >= 0); }
  function render() {
    var q = clean($('q').value, 80).toLowerCase(), s = $('subj').value, newest = $('sort').value === 'new';
    var L = data.lec.filter(function (x) { return match(x, q, s); }), P = data.pdf.filter(function (x) { return match(x, q, s); });
    if (newest) { L = L.slice().reverse(); P = P.slice().reverse(); }
    var lw = $('lec-list'), pw = $('pdf-list');
    lw.replaceChildren(); pw.replaceChildren();
    L.forEach(function (it) {
      var b = h('button', 'lec'); b.type = 'button';
      var th = h('span', 'thumb'), img = document.createElement('img');
      img.src = 'https://i.ytimg.com/vi/' + it.id + '/mqdefault.jpg'; img.alt = ''; img.loading = 'lazy'; img.width = 320; img.height = 180; img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', function () { img.remove(); });
      th.appendChild(img); th.appendChild(h('span', 'play'));
      b.appendChild(th); b.appendChild(h('span', 'lt', it.title));
      if (it.sub) b.appendChild(h('span', 'ls', it.sub));
      b.setAttribute('aria-label', 'Play lecture: ' + it.title);
      b.addEventListener('click', function () { openPlayer(it, b); });
      lw.appendChild(b);
    });
    P.forEach(function (it) {
      var li = h('li'), a = h('a', 'row'); a.href = 'https://drive.google.com/file/d/' + it.id + '/view'; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.appendChild(h('span', 'ico', 'PDF'));
      var t = h('span', 'rt'); t.appendChild(h('span', 'rn', it.title));
      var meta = [it.sub, it.desc].filter(Boolean).join(' — '); if (meta) t.appendChild(h('span', 'rm', meta));
      a.appendChild(t); li.appendChild(a); pw.appendChild(li);
    });
    var le = $('lec-empty'), pe = $('pdf-empty');
    var msg = status === 'loading' ? 'Loading…' : status === 'error' ? 'Content load nahi ho paya. Thodi der baad dobara try karo.' :
      status === 'columns' ? 'Sheet ke columns galat hain. Pehli row me type, title, link, subject, description, show hona chahiye.' :
      status === 'nosheet' ? 'Abhi sheet connect nahi hai.' : '';
    le.hidden = !(msg || !L.length); pe.hidden = !(msg || !P.length);
    le.textContent = msg || (data.lec.length ? 'Is search me koi lecture nahi mila.' : 'Lectures jaldi aa rahe hain.');
    pe.textContent = msg || (data.pdf.length ? 'Is search me koi PDF nahi mili.' : 'Study material jaldi aa raha hai.');
    $('hero-count').textContent = status === 'ok' ? data.lec.length + ' lectures · ' + data.pdf.length + ' PDFs' : '';
  }
  function fillSubjects() {
    var seen = {}, sel = $('subj');
    data.lec.concat(data.pdf).forEach(function (x) { if (x.sub) seen[x.sub] = 1; });
    Object.keys(seen).sort().slice(0, 40).forEach(function (s) { var o = h('option', '', s); o.value = s; sel.appendChild(o); });
  }
  ['q', 'subj', 'sort'].forEach(function (id) { $(id).addEventListener('input', render); });

  /* ---------- load sheet ---------- */
  async function load() {
    var sh = S.sheet || {};
    if (!PUB.test(String(sh.pub || '')) || !GID.test(String(sh.gid == null ? '0' : sh.gid))) { status = 'nosheet'; return render(); }
    var csv = '';
    try {
      var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 15000);
      var res = await fetch('https://docs.google.com/spreadsheets/d/e/' + sh.pub + '/pub?gid=' + sh.gid + '&single=true&output=csv', { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      clearTimeout(t);
      if (!res.ok) throw new Error('http');
      csv = await res.text();
      if (csv.length > 3000000 || /^\s*</.test(csv)) throw new Error('bad');   // HTML = sheet not published
      try { localStorage.setItem(CACHE_KEY, csv); } catch (e) {}
    } catch (e) {
      try { csv = localStorage.getItem(CACHE_KEY) || ''; } catch (e2) {}   // offline fallback — still validated below
    }
    if (!csv) { status = 'error'; return render(); }
    var m = build(csv);
    if (m.error) { status = m.error; return render(); }
    data = m; status = 'ok'; fillSubjects(); render();
  }
  render(); load();
})();
