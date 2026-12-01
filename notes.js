/* Emerging Sciences: Short Notes store.
   Everything you may want to change lives in notes-data.js. You never need to edit this file.
   Flow: choose price -> your details -> (3 short questions only for "I can't afford this") -> UPI payment + UTR -> request saved
   in your private Google Form / Sheet. Nothing is stored on GitHub, so the PDFs can never be downloaded for free from the site. */
(function () {
  'use strict';
  var C = window.ES_NOTES || {}, S = window.ES_SUPPORT || {};
  var root = document.getElementById('nt');
  if (!root) return;

  var KEYS = ['oid', 'name', 'email', 'contact', 'item', 'plan', 'pay', 'utr', 'income', 'details'];
  var NAMES = { canpay: 'Can pay', status: 'Status', exam: 'Exam', earners: 'Earners', reason: 'Reason' };
  var LABEL = { supporter: 'Supporter price', student: 'Student price', need: 'I can\u2019t afford this' };
  var upiId = String(C.upi || S.upi || '').trim();
  var payee = String(C.payeeName || S.name || 'Emerging Sciences').trim();
  var hours = +C.replyHours || 48;
  var mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  var setupMode = /[?&]setup=1(&|$)/.test(location.search);
  var products = (C.products || []).filter(function (p) { return p && p.id && p.price && p.title; });
  var needOpen = !(C.needBased && C.needBased.open === false);
  var needQs = C.needQuestions || [];

  /* ---------------- small helpers ---------------- */
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rs(n) { return '\u20B9' + Number(n || 0).toLocaleString('en-IN'); }
  function find(id) { for (var i = 0; i < products.length; i++) if (products[i].id === id) return products[i]; return null; }
  function priceFor(p, plan) { return plan === 'supporter' ? +p.price.supporter : +p.price.student; }
  function copy(text, btn) {
    function ok() { var o = btn.getAttribute('data-l') || btn.textContent; btn.setAttribute('data-l', o); btn.textContent = 'Copied \u2713'; setTimeout(function () { btn.textContent = o; }, 1600); }
    function fb() { var a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { } document.body.removeChild(a); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fb); else fb();
  }
  function newOid() {
    var a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', s = '', r = [], i;
    try { var u = new Uint8Array(6); (window.crypto || window.msCrypto).getRandomValues(u); r = Array.prototype.slice.call(u); } catch (e) { for (i = 0; i < 6; i++) r.push(Math.floor(Math.random() * 256)); }
    for (i = 0; i < 6; i++) s += a.charAt(r[i] % a.length);
    return 'ESN-' + s;
  }
  function getOrders() { try { return JSON.parse(localStorage.getItem('es_notes_orders') || '[]'); } catch (e) { return []; } }
  function saveOrder(o) { try { var a = getOrders(); a.unshift(o); localStorage.setItem('es_notes_orders', JSON.stringify(a.slice(0, 20))); } catch (e) { } }

  /* ---------------- Google Form link -> field map ----------------
     The owner pastes the "pre-filled link" (each question filled with its key word: oid, name, email ...).
     We read the form id and the entry numbers from it, so nothing has to be typed by hand. */
  function parseForm() {
    var f = C.form || {}, res = { ok: false, id: '', map: {}, missing: [], err: '', others: [], auto: null };
    if (f.id && f.entries) { res.id = String(f.id); KEYS.forEach(function (k) { if (f.entries[k]) res.map[k] = String(f.entries[k]); }); }
    else {
      var link = String(f.prefillLink || '').trim();
      if (!link) { res.err = 'Form link is empty.'; return res; }
      var m = link.match(/\/forms\/d\/e\/([A-Za-z0-9_-]+)/);
      if (!m) { res.err = 'This is not a Google Form link. It must contain /forms/d/e/.../viewform'; return res; }
      res.id = m[1];
      var u; try { u = new URL(link); } catch (e) { res.err = 'The link could not be read. Copy it again.'; return res; }
      u.searchParams.forEach(function (v, k) {
        if (!/^entry\.\d+$/.test(k)) return;
        var key = String(v).trim().toLowerCase();
        if (KEYS.indexOf(key) > -1 && !res.map[key]) res.map[key] = k; else res.others.push({ k: k, v: String(v) });
      });
    }
    res.missing = KEYS.filter(function (k) { return !res.map[k]; });
    /* Browsers often autofill the real name/email into a pre-filled box. If exactly one key word is missing and exactly one
       box has some other text, that box is the missing one. */
    if (res.missing.length === 1 && res.others.length === 1) {
      res.map[res.missing[0]] = res.others[0].k; res.auto = { key: res.missing[0], entry: res.others[0].k, value: res.others[0].v };
      res.others = []; res.missing = [];
    }
    res.ok = !!res.id && res.missing.length === 0;
    if (!res.ok && !res.err) res.err = 'These questions were not found in the link: ' + res.missing.join(', ');
    return res;
  }
  function ordersOpen(F) { F = F || parseForm(); return F.ok && !!upiId && products.length > 0; }

  function post(rec) {
    var F = parseForm();
    if (!F.ok) return Promise.reject(new Error('The order form is not connected yet.'));
    var b = new URLSearchParams();
    KEYS.forEach(function (k) { b.append(F.map[k], rec[k] == null ? '' : String(rec[k])); });
    return fetch('https://docs.google.com/forms/d/e/' + F.id + '/formResponse', {
      method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: b.toString()
    });
  }

  /* ---------------- the page ---------------- */
  function card(p) {
    var open = ordersOpen();
    return '<article class="nt-card"><button type="button" class="nt-prev" data-prev="' + esc(p.id) + '" aria-label="Open preview of ' + esc(p.title) + '">'
      + (p.preview ? '<img src="' + esc(p.preview) + '" alt="Preview of page 1: ' + esc(p.title) + '" loading="lazy">' : '')
      + '<span class="nt-zoom">Tap to zoom</span></button>'
      + '<div class="nt-body"><h3>' + esc(p.title) + '</h3>' + (p.sub ? '<p class="nt-sub">' + esc(p.sub) + '</p>' : '')
      + '<ul class="nt-tp">' + (p.topics || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'
      + '<div class="nt-pr"><span class="p"><b>' + rs(p.price.supporter) + '</b>Supporter</span><span class="p"><b>' + rs(p.price.student) + '</b>Student</span>'
      + (needOpen ? '<span class="fr">Free if you can\u2019t afford</span>' : '') + '</div>'
      + '<div class="nt-act"><button type="button" class="nt-btn full" data-buy="' + esc(p.id) + '"' + (open ? '' : ' disabled') + '>' + (open ? 'Get these notes' : 'Orders open soon') + '</button></div></div></article>';
  }

  function setupHTML(F) {
    var rows = KEYS.map(function (k) { return '<tr><td><code>' + k + '</code></td><td class="' + (F.map[k] ? 'y' : 'n') + '">' + (F.map[k] ? '\u2713 ' + esc(F.map[k]) : '\u2717 not found') + '</td></tr>'; }).join('');
    var prod = products.map(function (p) {
      var okP = isFinite(+p.price.supporter) && isFinite(+p.price.student) && +p.price.supporter > 0 && +p.price.student > 0;
      return '<tr><td>' + esc(p.title) + '</td><td class="' + (okP ? 'y' : 'n') + '">' + (okP ? '\u2713 ' + rs(p.price.supporter) + ' / ' + rs(p.price.student) : '\u2717 price missing') + '</td>'
        + '<td data-pv="' + esc(p.preview || '') + '">checking\u2026</td></tr>';
    }).join('');
    return '<section class="card nt-chk" style="margin-bottom:18px"><h3>Setup check</h3>'
      + '<p style="margin:6px 0 0;color:var(--text2)">Only you need this page. Every line must show a green tick before you share the page.</p>'
      + '<table><tr><td>Google Form id</td><td class="' + (F.id ? 'y' : 'n') + '">' + (F.id ? '\u2713 <code>' + esc(F.id.slice(0, 14)) + '\u2026</code>' : '\u2717 ' + esc(F.err)) + '</td></tr>'
      + '<tr><td>UPI id</td><td class="' + (upiId ? 'y' : 'n') + '">' + (upiId ? '\u2713 <code>' + esc(upiId) + '</code> \u00b7 name: ' + esc(payee) : '\u2717 add it in support-data.js or notes-data.js') + '</td></tr></table>'
      + '<b>Form questions found in your link</b><table>' + rows + '</table>'
      + (F.auto ? '<p style="margin:0 0 8px;color:var(--text2)">\u2713 <code>' + esc(F.auto.key) + '</code> was matched automatically to <code>' + esc(F.auto.entry) + '</code> (its text in your link was \u201c' + esc(F.auto.value) + '\u201d, probably browser autofill). It works, but it is better to make a fresh pre-filled link and type exactly <code>' + esc(F.auto.key) + '</code> there.</p>' : '')
      + (F.id && F.missing.length ? '<p class="n" style="margin:0 0 8px">Missing: ' + esc(F.missing.join(', ')) + '. In the pre-filled link, type exactly this word in that question.</p>'
        + (F.others.length ? '<p style="margin:0 0 4px;color:var(--text2)">These boxes in your link contain other text:</p><table>' + F.others.map(function (o) { return '<tr><td><code>' + esc(o.k) + '</code></td><td><code>' + esc(o.v || '(empty)') + '</code></td></tr>'; }).join('') + '</table>' : '<p style="margin:0 0 8px;color:var(--text2)">The link has no box for it at all. Make sure the form has that question, then copy the pre-filled link again.</p>') : '')
      + '<b>Notes</b><table>' + prod + '</table>'
      + '<button type="button" class="nt-btn alt" data-act="test"' + (F.ok ? '' : ' disabled') + '>Send a test request</button>'
      + '<div id="ntTest" style="margin-top:8px;color:var(--text2)"></div></section>';
  }

  function draw() {
    var F = parseForm(), open = ordersOpen(F), h = '';
    if (setupMode) h += setupHTML(F);
    h += '<section class="nt-hero"><h1>Short Notes for IIT JAM Mathematics</h1>'
      + '<p class="lead" style="margin:0 0 12px">Chapter-wise one-shot revision notes: theory, formulas and the traps that exam questions use. '
      + '<b>All lectures, study material, PYQs and mock tests on this website stay free.</b> These notes are an optional extra, and '
      + '<b>free for any student who cannot afford them</b>.</p>'
      + '<div class="nt-chips"><span>Free if you can\u2019t afford</span><span>Pay by UPI</span><span>PDF on your email within ' + hours + ' hours</span></div>'
      + (open ? '' : '<div class="nt-soon">Orders will open very soon. Please check back in a few days.</div>') + '</section>';
    h += '<h2>Available notes</h2>';
    h += products.length ? '<div class="nt-grid">' + products.map(card).join('') + '</div>' : '<div class="card">New notes are coming soon.</div>';
    h += '<h2>How it works</h2><div class="nt-how"><div><b>1</b><p>Choose your price: supporter, student, or \u201cI can\u2019t afford this\u201d.</p></div>'
      + '<div><b>2</b><p>Pay by UPI and enter the 12-digit UTR. For a free request, answer a few short questions instead.</p></div>'
      + '<div><b>3</b><p>We check it and email you the PDF within ' + hours + ' hours.</p></div></div>';
    h += '<div class="card nt-warn" style="margin-top:16px"><b>Stay safe.</b> Pay only to the UPI id shown in the payment step. The name must show <b>' + esc(payee) + '</b>. We never ask for your PIN or OTP and never send a \u201ccollect\u201d request.</div>';
    if ((C.faq || []).length) h += '<h2>Questions</h2>' + C.faq.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>'; }).join('');
    var mine = getOrders();
    if (mine.length) h += '<h2>Your requests on this device</h2><div class="card nt-mine">' + mine.map(function (o) { return '<div><span>' + esc(o.item) + '</span><code>' + esc(o.oid) + '</code></div>'; }).join('')
      + '<p style="margin:10px 0 0;font-size:13px">Keep your order ID. If the PDF does not come within ' + hours + ' hours, message us with it' + (C.contactUrl ? ' on <a href="' + esc(C.contactUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(C.contactLabel || 'Telegram') + '</a>' : '') + '.</p></div>';
    h += '<p style="margin:26px 0 0;font-size:13.5px;color:var(--text2)"><a href="privacy.html">Privacy</a> \u00b7 <a href="support.html">Support Emerging Sciences</a></p>';
    root.innerHTML = h;
    if (setupMode) {
      Array.prototype.forEach.call(root.querySelectorAll('[data-pv]'), function (td) {
        var src = td.getAttribute('data-pv'); if (!src) { td.className = 'n'; td.textContent = '\u2717 no preview image'; return; }
        var im = new Image(); im.onload = function () { td.className = 'y'; td.textContent = '\u2713 preview found'; }; im.onerror = function () { td.className = 'n'; td.textContent = '\u2717 ' + src + ' not found'; }; im.src = src;
      });
    }
  }

  /* ---------------- order dialog ---------------- */
  var st = null, ov = null;

  function needAmount() {
    var q = null; needQs.forEach(function (x) { if (x.k === 'canpay') q = x; });
    var i = +st.ans.canpay; if (!q || isNaN(i) || !q.opts[i]) return 0;
    var v = q.opts[i].v; return v === 'student' ? priceFor(st.p, 'student') : (+v || 0);
  }
  function openFlow(pid) {
    var p = find(pid); if (!p || !ordersOpen()) return;
    st = { p: p, plan: '', step: 'plan', trail: [], name: '', email: '', contact: '', ans: {}, confirm: false, amount: 0, utr: '', oid: '', err: '', busy: false };
    ov = document.createElement('div'); ov.className = 'nt-ov';
    ov.innerHTML = '<div class="nt-dlg" role="dialog" aria-modal="true" aria-labelledby="ntT" id="ntDlg"></div>';
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    ov.addEventListener('click', onDlg); ov.addEventListener('input', onField); ov.addEventListener('change', onField);
    document.addEventListener('keydown', onKey);
    render();
  }
  function closeFlow() { if (!ov) return; document.removeEventListener('keydown', onKey); ov.parentNode.removeChild(ov); ov = null; st = null; document.body.style.overflow = ''; draw(); }
  function onKey(e) { if (e.key === 'Escape') closeFlow(); }

  function head(title, label) { return '<div class="nt-dh"><h3 id="ntT">' + title + '</h3><button type="button" class="nt-x" data-act="close" aria-label="Close">\u2715</button></div>' + (label ? '<div class="nt-st">' + label + ' \u00b7 ' + esc(st.p.title) + '</div>' : ''); }
  function errBox() { return '<div class="nt-err" role="alert">' + esc(st.err) + '</div>'; }
  function nav(nextLabel, backOk) { return '<div class="nt-row">' + (backOk ? '<button type="button" class="nt-btn alt" data-act="back">Back</button>' : '') + '<button type="button" class="nt-btn" data-act="next"' + (st.busy ? ' disabled' : '') + '>' + nextLabel + '</button></div>'; }

  function render() {
    var d = document.getElementById('ntDlg'); if (!d) return;
    var p = st.p, h = '';
    if (st.step === 'plan') {
      h += head('Choose your price', 'Step 1 of 3') + '<p style="margin:0;color:var(--text2);font-size:14px">The notes are the same for everyone.</p>';
      [['supporter', rs(p.price.supporter) + ' \u00b7 Supporter price', 'Pay the full price. It helps keep notes free for students who cannot pay.'],
       ['student', rs(p.price.student) + ' \u00b7 Student price', 'Pay the student price.'],
       ['need', 'I can\u2019t afford this', needOpen ? 'Get it free, or pay what you can. No documents needed, just a few short questions.' : (C.needBased && C.needBased.closedText) || 'Free copies are closed right now.']
      ].forEach(function (o) {
        var off = o[0] === 'need' && !needOpen;
        h += '<label class="nt-pill' + (st.plan === o[0] ? ' on' : '') + (off ? ' off' : '') + '"><input type="radio" name="plan" value="' + o[0] + '" data-f="plan"' + (st.plan === o[0] ? ' checked' : '') + (off ? ' disabled' : '') + '><b>' + esc(o[1]) + '</b><span>' + esc(o[2]) + '</span></label>';
      });
      h += errBox() + nav('Continue', false);
    } else if (st.step === 'who') {
      h += head('Your details', 'Step 2 of 3') + '<p style="margin:0;color:var(--text2);font-size:14px">We email the PDF to the address you write here.</p>'
        + '<label class="nt-lab" for="f_name">Your name</label><input class="nt-in" id="f_name" data-f="name" autocomplete="name" maxlength="60" value="' + esc(st.name) + '">'
        + '<label class="nt-lab" for="f_email">Email (Gmail is best, the PDF is shared on Google Drive)</label><input class="nt-in" id="f_email" data-f="email" type="email" inputmode="email" autocomplete="email" maxlength="80" value="' + esc(st.email) + '">'
        + '<label class="nt-lab" for="f_contact">Telegram or WhatsApp <small>(optional, only if email fails)</small></label><input class="nt-in" id="f_contact" data-f="contact" maxlength="60" value="' + esc(st.contact) + '">'
        + '<p style="margin:12px 0 0;color:var(--text3);font-size:12.5px">If you are under 18, please ask a parent or guardian to place the order with their email.</p>'
        + errBox() + nav('Continue', true);
    } else if (st.step === 'need') {
      h += head('A few short questions', 'Step 3 of 3') + '<p style="margin:0;color:var(--text2);font-size:14px">This only helps us decide fairly. No documents are needed. Answer honestly, free copies are limited.</p>';
      needQs.forEach(function (q) {
        var id = 'q_' + q.k;
        h += '<label class="nt-lab" for="' + id + '">' + esc(q.q) + '</label>';
        if (q.type === 'text') h += '<textarea class="nt-ta" id="' + id + '" data-q="' + esc(q.k) + '" maxlength="' + (q.max || 200) + '">' + esc(st.ans[q.k] || '') + '</textarea>';
        else {
          h += '<select class="nt-sel" id="' + id + '" data-q="' + esc(q.k) + '"><option value="">Choose\u2026</option>';
          q.opts.forEach(function (o, i) { var l = typeof o === 'object' ? o.l : o; var v = typeof o === 'object' ? String(i) : l; h += '<option value="' + esc(v) + '"' + (String(st.ans[q.k]) === v ? ' selected' : '') + '>' + esc(l) + '</option>'; });
          h += '</select>';
        }
      });
      h += '<label class="nt-pill" style="margin-top:16px"><input type="checkbox" data-f="confirm"' + (st.confirm ? ' checked' : '') + '><span style="margin-left:0;display:inline">' + esc(C.needConfirm || 'I have given true information.') + '</span></label>';
      h += errBox() + nav(st.busy ? 'Sending\u2026' : 'Continue', true);
    } else if (st.step === 'pay') {
      var link = 'upi://pay?pa=' + encodeURIComponent(upiId) + '&pn=' + encodeURIComponent(payee) + '&am=' + st.amount.toFixed(2) + '&cu=INR&tn=' + encodeURIComponent(st.oid);
      var qr = ''; try { var q = qrcode(0, 'M'); q.addData(link); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true, alt: 'UPI payment QR code' }); } catch (e) { qr = ''; }
      h += head('Pay ' + rs(st.amount) + ' by UPI', 'Last step')
        + '<div class="nt-amt"><small>Pay exactly</small><b>' + rs(st.amount) + '</b><small>to ' + esc(payee) + '</small></div>'
        + '<ol class="nt-list" style="margin-top:6px"><li>Copy the UPI id below.</li>'
        + '<li>Open any UPI app (PhonePe, Google Pay, Paytm, BHIM) and choose <b>Pay to UPI ID</b>.</li>'
        + '<li>Paste it, check that the name shows <b>' + esc(payee) + '</b>, and enter exactly <b>' + rs(st.amount) + '</b>. Write <b>' + esc(st.oid) + '</b> in the remark.</li>'
        + '<li>After paying, type the 12-digit UTR below.</li></ol>'
        + '<div style="margin:10px 0 4px"><span class="nt-code">' + esc(upiId) + '</span><button type="button" class="nt-btn alt" style="min-height:38px;padding:8px 12px" data-act="copyupi">Copy UPI id</button></div>'
        + (qr ? '<p style="margin:12px 0 0;color:var(--text2);font-size:14px">Or scan this QR with any UPI app. On one phone: take a screenshot, then in your UPI app choose <b>Scan</b> and pick the screenshot from your gallery.</p><div class="nt-qr">' + qr + '</div>' : '')
        + '<label class="nt-lab" for="f_utr">UTR / UPI reference number <small>(12 digits, shown in your payment app after paying)</small></label>'
        + '<input class="nt-in" id="f_utr" data-f="utr" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="e.g. 412345678901" value="' + esc(st.utr) + '">'
        + errBox() + '<div class="nt-row"><button type="button" class="nt-btn alt" data-act="back">Back</button><button type="button" class="nt-btn" data-act="next"' + (st.busy ? ' disabled' : '') + '>' + (st.busy ? 'Sending\u2026' : 'I have paid') + '</button></div>'
        + '<p style="margin:12px 0 0;color:var(--text3);font-size:12.5px">Pay only to this UPI id. We never ask for your PIN or OTP. If a UPI app shows a \u201cpayment may fail\u201d alert, use the UPI id or QR above instead of a payment link.</p>';
    } else if (st.step === 'done') {
      var paid = st.amount > 0;
      h += '<div class="nt-dh"><span></span><button type="button" class="nt-x" data-act="close" aria-label="Close">\u2715</button></div>'
        + '<div class="nt-ok">\u2713</div><h3 id="ntT" style="text-align:center;font:700 21px \'Space Grotesk\',sans-serif">Request received</h3>'
        + '<div class="nt-oid">' + esc(st.oid) + '</div><div style="text-align:center"><button type="button" class="nt-btn alt" style="min-height:38px;padding:8px 14px" data-act="copyoid">Copy order ID</button></div>'
        + '<ul class="nt-list"><li>' + (paid ? 'We will check your payment (UTR ' + esc(st.utr) + ') and email the PDF to <b>' + esc(st.email) + '</b>' : 'We will review your request and email the PDF to <b>' + esc(st.email) + '</b> if it is approved') + ' within <b>' + hours + ' hours</b>.</li>'
        + '<li>The PDF comes as a Google Drive share. Please also look in your Spam folder.</li>'
        + '<li>Keep this order ID. ' + (C.contactUrl ? 'If nothing comes in time, message us on <a href="' + esc(C.contactUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(C.contactLabel || 'Telegram') + '</a> with it.' : 'If nothing comes in time, contact us with it.') + '</li></ul>'
        + '<div class="nt-row"><button type="button" class="nt-btn" data-act="close">Done</button></div>';
    }
    d.innerHTML = h;
    var f = d.querySelector('input.nt-in,select,textarea'); if (f && st.step !== 'plan') { try { f.focus({ preventScroll: true }); } catch (e) { } }
  }

  function validate() {
    if (st.step === 'plan') { if (!st.plan) return 'Please choose one option.'; return ''; }
    if (st.step === 'who') {
      if (st.name.trim().length < 2) return 'Please write your name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(st.email.trim())) return 'Please write a correct email address.';
      return '';
    }
    if (st.step === 'need') {
      for (var i = 0; i < needQs.length; i++) {
        var q = needQs[i], v = st.ans[q.k];
        if (q.type === 'text') { if (String(v || '').trim().length < 10) return 'Please write one or two lines about why you need the notes.'; }
        else if (v === undefined || v === '') return 'Please answer: ' + q.q;
      }
      if (!st.confirm) return 'Please tick the box to confirm.';
      return '';
    }
    if (st.step === 'pay') { if (!/^\d{12}$/.test(st.utr)) return 'The UTR is a 12-digit number. Please check it in your payment app.'; return ''; }
    return '';
  }

  function recFromState() {
    var p = st.p, rec = { oid: st.oid, name: st.name.trim(), email: st.email.trim(), contact: st.contact.trim(), item: p.title + ' [' + p.id + ']', plan: st.plan, pay: String(st.amount), utr: st.utr, income: '', details: '' };
    if (st.plan === 'need') {
      var parts = [], lab = {};
      needQs.forEach(function (q) {
        var v = st.ans[q.k], t = '';
        if (q.type === 'text') t = String(v || '').trim().replace(/\s+/g, ' ');
        else { var o = q.opts[q.opts.some(function (x) { return typeof x === 'object'; }) ? +v : q.opts.indexOf(v)]; t = o == null ? '' : (typeof o === 'object' ? o.l : o); }
        if (q.k === 'income') rec.income = t; else parts.push((NAMES[q.k] || (q.k.charAt(0).toUpperCase() + q.k.slice(1))) + ': ' + t);
      });
      rec.details = parts.join(' | ');
    } else rec.details = LABEL[st.plan] || '';
    return rec;
  }

  function submit() {
    if (!st.oid) st.oid = newOid();
    st.busy = true; st.err = ''; render();
    var rec = recFromState();
    post(rec).then(function () {
      saveOrder({ oid: rec.oid, item: st.p.title, plan: st.plan, t: Date.now() });
      st.busy = false; st.step = 'done'; st.trail = []; render();
    }).catch(function (e) {
      st.busy = false;
      st.err = 'Could not send. Please check your internet and press the button again. If it keeps failing, message us on ' + (C.contactLabel || 'Telegram') + ' with your order ID ' + st.oid + '.';
      render();
    });
  }

  function next() {
    if (!st || st.busy) return;
    var e = validate(); if (e) { st.err = e; render(); return; }
    st.err = '';
    var cur = st.step;
    if (cur === 'plan') { st.trail.push('plan'); st.step = 'who'; }
    else if (cur === 'who') {
      st.trail.push('who');
      if (st.plan === 'need') st.step = 'need';
      else { st.amount = priceFor(st.p, st.plan); if (!st.oid) st.oid = newOid(); st.step = 'pay'; }
    } else if (cur === 'need') {
      st.amount = needAmount();
      if (st.amount > 0) { st.trail.push('need'); if (!st.oid) st.oid = newOid(); st.step = 'pay'; } else { submit(); return; }
    } else if (cur === 'pay') { submit(); return; }
    render();
  }
  function back() { if (!st || st.busy || !st.trail.length) return; st.err = ''; st.step = st.trail.pop(); render(); }

  function onField(e) {
    if (!st) return; var t = e.target, f = t.getAttribute && t.getAttribute('data-f'), q = t.getAttribute && t.getAttribute('data-q');
    if (f !== 'plan' && st.err) { st.err = ''; var eb = document.querySelector('#ntDlg .nt-err'); if (eb) eb.textContent = ''; }
    if (f === 'plan') { st.plan = t.value; st.err = ''; render(); return; }
    if (f === 'confirm') { st.confirm = t.checked; return; }
    if (f === 'utr') { var v = t.value.replace(/\D/g, '').slice(0, 12); if (v !== t.value) t.value = v; st.utr = v; return; }
    if (f === 'name' || f === 'email' || f === 'contact') { st[f] = t.value; return; }
    if (q) st.ans[q] = t.value;
  }
  function onDlg(e) {
    if (e.target === ov) { closeFlow(); return; }
    var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'close') closeFlow(); else if (a === 'next') next(); else if (a === 'back') back();
    else if (a === 'copyupi') copy(upiId, b); else if (a === 'copyoid') copy(st.oid, b);
  }

  /* ---------------- page clicks ---------------- */
  root.addEventListener('click', function (e) {
    var buy = e.target.closest && e.target.closest('[data-buy]');
    if (buy) { openFlow(buy.getAttribute('data-buy')); return; }
    var pv = e.target.closest && e.target.closest('[data-prev]');
    if (pv) {
      var p = find(pv.getAttribute('data-prev')); if (!p || !p.preview) return;
      var lb = document.createElement('div'); lb.className = 'nt-lb'; lb.innerHTML = '<img src="' + esc(p.preview) + '" alt="Preview of ' + esc(p.title) + '">';
      lb.onclick = function () { document.body.removeChild(lb); }; document.body.appendChild(lb); return;
    }
    var act = e.target.closest && e.target.closest('[data-act="test"]');
    if (act) {
      var out = document.getElementById('ntTest'); act.disabled = true; out.textContent = 'Sending\u2026';
      post({ oid: 'TEST-' + newOid().slice(4), name: 'Test', email: 'test@example.com', contact: '', item: 'TEST (setup check)', plan: 'TEST', pay: '0', utr: '', income: '', details: 'Sent from notes.html?setup=1' })
        .then(function () { out.innerHTML = '\u2713 Sent. Open your Google Sheet. A new row with plan <b>TEST</b> should appear in a few seconds. If it does not, check that the form accepts responses and does not require sign-in.'; act.disabled = false; })
        .catch(function () { out.textContent = '\u2717 Could not send. Check your internet.'; act.disabled = false; });
    }
  });

  window.__NOTES = { parseForm: parseForm, recFromState: function () { return st ? recFromState() : null; } };
  draw();
})();
