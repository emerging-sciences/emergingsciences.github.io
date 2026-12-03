/* Teacher website builder. Everything runs in the browser: nothing is uploaded anywhere.
   SECURITY: all inputs are validated + length-capped, the logo is re-encoded through a canvas (strips scripts/EXIF),
   config.js is written with JSON escaping (< > & U+2028/9 escaped), and HTML placeholders are HTML-escaped. */
(function () {
  'use strict';
  var W = window.ES_WIZ || {};
  var $ = function (id) { return document.getElementById(id); };
  var enc = new TextEncoder();
  // [file on this site, name inside the ZIP]. GitHub Pages hides files starting with '_', so _headers is stored as headers.txt.
  var TEMPLATE = [['index.html', 'index.html'], ['style.css', 'style.css'], ['boot.js', 'boot.js'], ['app.js', 'app.js'], ['headers.txt', '_headers', true], ['robots.txt', 'robots.txt', true], ['README.txt', 'README.txt', true]];   // 3rd item true = optional
  var LIM = { name: 40, tagline: 90, teacher: 60, about: 600 };
  var SOCIAL = [
    { k: 'youtube', label: 'YouTube channel', hosts: ['youtube.com', 'youtu.be'] },
    { k: 'telegram', label: 'Telegram', hosts: ['t.me', 'telegram.me'] },
    { k: 'instagram', label: 'Instagram', hosts: ['instagram.com'] },
    { k: 'whatsapp', label: 'WhatsApp', hosts: ['wa.me', 'whatsapp.com'] },
    { k: 'x', label: 'X (Twitter)', hosts: ['x.com', 'twitter.com'] },
    { k: 'facebook', label: 'Facebook', hosts: ['facebook.com', 'fb.com'] },
    { k: 'linkedin', label: 'LinkedIn', hosts: ['linkedin.com'] }
  ];
  var gated = Array.isArray(W.ACCESS_HASHES) && W.ACCESS_HASHES.length > 0;

  /* ---------- sanitizers ---------- */
  function one(s, n) { return String(s || '').replace(/[\u0000-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function multi(s, n) {
    return String(s || '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
      .split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).filter(Boolean).join('\n').slice(0, n);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function jsonSafe(o) { return JSON.stringify(o).replace(/[<>&\u2028\u2029]/g, function (c) { return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4); }); }
  function hostOk(host, list) { host = host.toLowerCase(); return list.some(function (d) { return host === d || host.slice(-d.length - 1) === '.' + d; }); }
  function httpsLink(raw, hosts) {
    try { var u = new URL(raw); if (u.protocol !== 'https:' || u.username || u.password || !hostOk(u.hostname, hosts)) return ''; return u.href.slice(0, 300); } catch (e) { return ''; }
  }
  function parseSheet(raw) {
    var u; try { u = new URL(String(raw).trim()); } catch (e) { return null; }
    if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com') return null;
    var m = u.pathname.match(/^\/spreadsheets\/d\/e\/(2PACX-[A-Za-z0-9_-]{20,250})\/pub$/);
    if (!m || String(u.searchParams.get('output') || '').toLowerCase() !== 'csv') return null;
    var gid = u.searchParams.get('gid') || '0';
    return /^\d{1,12}$/.test(gid) ? { pub: m[1], gid: gid } : null;
  }
  async function sha256(s) {
    var b = await crypto.subtle.digest('SHA-256', enc.encode(s));
    return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }

  /* ---------- ZIP (store, no compression, no libraries) ---------- */
  var CRC = (function () { var t = new Uint32Array(256), n, k, c; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(files) {
    var parts = [], central = [], offset = 0, now = new Date();
    var dt = ((Math.max(now.getFullYear(), 1980) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    var tm = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    files.forEach(function (f) {
      var nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, tm, true); lh.setUint16(12, dt, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(lh.buffer), nm, f.data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(12, tm, true); ch.setUint16(14, dt, true); ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), nm);
      offset += 30 + nm.length + sz;
    });
    var csz = central.reduce(function (s, p) { return s + p.length; }, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csz, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }

  /* ---------- logo -> icons ---------- */
  async function loadLogo(file) {
    if (file.size > 3 * 1024 * 1024) throw new Error('Logo 3 MB se chhota hona chahiye.');
    var b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    var png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47;
    var jpg = b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
    var webp = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
    if (!(png || jpg || webp)) throw new Error('Logo sirf PNG, JPG ya WEBP ho sakta hai.');
    var bmp;
    try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('Ye logo khul nahi paya. Doosri image try karo.'); }
    if (bmp.width * bmp.height > 50e6) throw new Error('Logo ki image bahut badi hai. Chhoti image chuno.');
    return bmp;
  }
  function renderPng(bmp, size, bg, pad) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, size, size); }
    var inner = size * (1 - 2 * (pad || 0)), s = Math.min(inner / bmp.width, inner / bmp.height), w = bmp.width * s, h = bmp.height * s;
    x.imageSmoothingQuality = 'high'; x.drawImage(bmp, (size - w) / 2, (size - h) / 2, w, h);
    return new Promise(function (res, rej) {
      c.toBlob(function (bl) { if (!bl) return rej(new Error('Icon nahi ban paya.')); bl.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/png');
    });
  }
  function makeIco(pngs) {   // pngs: [{size, data}] — ICO container with PNG images
    var n = pngs.length, off = 6 + 16 * n, total = off + pngs.reduce(function (s, p) { return s + p.data.length; }, 0);
    var out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint16(2, 1, true); dv.setUint16(4, n, true);
    pngs.forEach(function (p, i) {
      var o = 6 + 16 * i; out[o] = p.size; out[o + 1] = p.size; dv.setUint16(o + 4, 1, true); dv.setUint16(o + 6, 32, true);
      dv.setUint32(o + 8, p.data.length, true); dv.setUint32(o + 12, off, true); out.set(p.data, off); off += p.data.length;
    });
    return out;
  }

  /* ---------- UI helpers ---------- */
  var errBox = $('cs-errors');
  function showErrors(list) {
    errBox.replaceChildren();
    var p = document.createElement('b'); p.textContent = 'Ye theek karo:'; errBox.appendChild(p);
    var ul = document.createElement('ul');
    list.forEach(function (e) {
      var li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + e.id; a.textContent = e.msg;
      a.addEventListener('click', function (ev) { ev.preventDefault(); var t = $(e.id); if (t) { t.scrollIntoView({ block: 'center' }); t.focus(); } });
      li.appendChild(a); ul.appendChild(li);
    });
    errBox.appendChild(ul); errBox.hidden = false; errBox.focus(); errBox.scrollIntoView({ block: 'center' });
  }
  function status(t) { $('cs-status').textContent = t || ''; }

  /* build social inputs */
  SOCIAL.forEach(function (s) {
    var d = document.createElement('div'); d.className = 'cs-f';
    var l = document.createElement('label'); l.htmlFor = 'f-' + s.k; l.textContent = s.label;
    var i = document.createElement('input'); i.id = 'f-' + s.k; i.className = 'a-in'; i.type = 'url'; i.maxLength = 200; i.placeholder = 'https://' + s.hosts[0] + '/…'; i.autocomplete = 'off';
    d.appendChild(l); d.appendChild(i); $('f-social').appendChild(d);
  });
  if (gated) { $('cs-verify').hidden = false; if (/^https:\/\//.test(W.VERIFY_FORM || '')) { $('cs-vform').href = W.VERIFY_FORM; $('cs-vform').hidden = false; } }
  if (/^https:\/\//.test(W.SHEET_COPY || '')) { $('cs-copy').href = W.SHEET_COPY; $('cs-copy').hidden = false; $('cs-copy-none').hidden = true; }
  if (location.hash === '#admin') {
    $('cs-admin').hidden = false;
    $('adm-code').addEventListener('input', async function () { var v = this.value.trim().toLowerCase(); $('adm-hash').textContent = v ? await sha256(v) : ''; });
  }
  $('f-logo').addEventListener('change', async function () {
    var f = this.files[0], img = $('logo-prev');
    if (!f) { img.hidden = true; return; }
    try { var bmp = await loadLogo(f); img.src = URL.createObjectURL(await new Promise(function (r) { var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), s = Math.min(128 / bmp.width, 128 / bmp.height); x.drawImage(bmp, (128 - bmp.width * s) / 2, (128 - bmp.height * s) / 2, bmp.width * s, bmp.height * s); c.toBlob(r, 'image/png'); })); img.hidden = false; }
    catch (e) { img.hidden = true; this.value = ''; showErrors([{ id: 'f-logo', msg: e.message }]); }
  });

  /* ---------- validate ---------- */
  async function collect() {
    var errs = [], v = {};
    function bad(id, msg) { errs.push({ id: id, msg: msg }); }
    if (gated) {
      var code = one($('f-code').value, 60).toLowerCase();
      if (!code || W.ACCESS_HASHES.indexOf(await sha256(code)) < 0) bad('f-code', 'Access code galat hai. Verification form bharke approve karwao.');
    }
    v.name = one($('f-name').value, LIM.name); if (v.name.length < 3) bad('f-name', 'Website ka naam kam se kam 3 akshar ka likho.');
    v.tagline = one($('f-tagline').value, LIM.tagline);
    v.teacher = one($('f-teacher').value, LIM.teacher); if (v.teacher.length < 2) bad('f-teacher', 'Teacher ka naam likho.');
    v.about = multi($('f-about').value, LIM.about);
    v.accent = String($('f-accent').value || ''); if (!/^#[0-9a-fA-F]{6}$/.test(v.accent)) bad('f-accent', 'Color galat hai.');
    var th = document.querySelector('input[name="theme"]:checked'); v.theme = th && th.value === 'light' ? 'light' : 'dark';
    v.links = {};
    SOCIAL.forEach(function (s) {
      var raw = $('f-' + s.k).value.trim(); if (!raw) return;
      var ok = httpsLink(raw, s.hosts);
      if (ok) v.links[s.k] = ok; else bad('f-' + s.k, s.label + ': link https:// se shuru hona chahiye aur ' + s.hosts[0] + ' ka hona chahiye.');
    });
    var em = $('f-email').value.trim();
    if (em) { if (/^[^\s@<>"']{1,64}@[^\s@<>"']{1,200}\.[A-Za-z]{2,}$/.test(em) && em.length <= 120) v.email = em; else bad('f-email', 'Email sahi nahi lag raha.'); }
    v.sheet = parseSheet($('f-sheet').value);
    if (!v.sheet) bad('f-sheet', 'Sheet ka link sahi nahi hai. File → Share → Publish to web me sheet chuno, format CSV rakho, aur wo link paste karo (jisme /pub?...output=csv ho).');
    if (!$('f-logo').files[0]) bad('f-logo', 'Logo upload karo.');
    if (!$('f-a1').checked || !$('f-a2').checked) bad('f-a1', 'Dono zimmedaari wale box tick karo.');
    return { errs: errs, v: v };
  }

  /* ---------- build ---------- */
  async function fetchText(name) {   // returns null when the file is missing (404, or an HTML error page instead of the file)
    try {
      var r = await fetch('site-template/' + name + '?t=' + Date.now(), { cache: 'no-store', credentials: 'omit' });
      if (!r.ok) return null;
      var t = await r.text();
      if (name !== 'index.html' && /^\s*<(!doctype|html)/i.test(t)) return null;
      return t;
    } catch (e) { return null; }
  }
  $('cs-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var btn = $('cs-btn'); errBox.hidden = true; $('cs-done').hidden = true;
    btn.disabled = true; status('Check ho raha hai…');
    try {
      var r = await collect();
      if (r.errs.length) { status(''); showErrors(r.errs); return; }
      var v = r.v; status('Logo se icons ban rahe hain…');
      var bmp = await loadLogo($('f-logo').files[0]);
      var bg = v.theme === 'light' ? '#f6f7fb' : '#0b0e14';
      var p512 = await renderPng(bmp, 512), p192 = await renderPng(bmp, 192), p180 = await renderPng(bmp, 180, bg, 0.12);
      var p48 = await renderPng(bmp, 48), p32 = await renderPng(bmp, 32), p16 = await renderPng(bmp, 16);
      status('Website ki files ban rahi hain…');
      var cfg = { name: v.name, tagline: v.tagline, teacher: v.teacher, about: v.about, accent: v.accent, theme: v.theme, sheet: v.sheet, links: v.links, email: v.email || '', showCredit: false, year: new Date().getFullYear() };
      var files = [{ name: 'config.js', data: enc.encode('window.SITE = ' + jsonSafe(cfg) + ';\nObject.freeze(window.SITE);\n') }];
      var got = await Promise.all(TEMPLATE.map(function (t) { return fetchText(t[0]); }));
      var missing = TEMPLATE.filter(function (t, k) { return got[k] === null && !t[2]; }).map(function (t) { return 'site-template/' + t[0]; });
      if (missing.length) throw new Error('Ye files GitHub repo me nahi mili: ' + missing.join(', ') + '. Inhe repo ke site-template folder ke andar upload karo, phir 2 minute baad Ctrl+F5 dabake dobara try karo.');
      for (var i = 0; i < TEMPLATE.length; i++) {
        var txt = got[i];
        if (txt === null) continue;   // optional file missing: skip
        if (TEMPLATE[i][1] === 'index.html') {
          var desc = v.tagline || v.about.split('\n')[0] || (v.name + ' — lectures aur study material');
          txt = txt.replace('{{TITLE}}', function () { return esc(v.name + (v.tagline ? ' | ' + v.tagline : '')); })
                   .replace('{{DESC}}', function () { return esc(desc.slice(0, 160)); })
                   .replace('{{THEME_COLOR}}', bg);
        }
        files.push({ name: TEMPLATE[i][1], data: enc.encode(txt) });
      }
      files.push({ name: 'logo.png', data: p512 }, { name: 'icon-192.png', data: p192 }, { name: 'icon-512.png', data: p512 },
        { name: 'apple-touch-icon.png', data: p180 }, { name: 'favicon.png', data: p32 },
        { name: 'favicon.ico', data: makeIco([{ size: 16, data: p16 }, { size: 32, data: p32 }, { size: 48, data: p48 }]) });
      var slug = v.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'my-website';
      var url = URL.createObjectURL(makeZip(files)), a = $('cs-dl');
      if (a.dataset.u) URL.revokeObjectURL(a.dataset.u);
      a.href = url; a.dataset.u = url; a.download = slug + '-website.zip';
      status(''); $('cs-done').hidden = false; $('cs-done').focus(); $('cs-done').scrollIntoView({ block: 'start' });
    } catch (err) { status(''); showErrors([{ id: 'cs-btn', msg: err && err.message ? err.message : 'Kuch gadbad hui. Dobara try karo.' }]); }
    finally { btn.disabled = false; }
  });
})();
