/* ==========================================================================
   About section — self-assembling animation
   - index.html ka original About HTML as-is rehta hai (SEO + no-JS safe).
   - Jab section screen par aata hai: wireframe -> cursors type karte hain -> styling.
   - "Replay" button se dobara chala sakte ho. prefers-reduced-motion me animation skip.
   Edit: neeche CONFIG me cursor ke naam / colors / speed badal sakte ho.
   ========================================================================== */
(function () {
  'use strict';

  var CONFIG = {
    cursors: [ // name tag + color (exam names — site ke hisaab se)
      { n: 'IIT JAM',  c: '#4F8CFF' },
      { n: 'CUET PG',  c: '#34D399' },
      { n: 'TIFR',     c: '#FFD700' },
      { n: 'GATE',     c: '#F472B6' },
      { n: 'CSIR NET', c: '#00E5FF' },
      { n: 'NBHM',     c: '#FB923C' }
    ],
    charsPerSec: 70,      // typing speed
    maxTypeMs: 3200,      // lambe paragraph bhi itne se zyada nahi
    startThreshold: 0.35  // card kitna dikhe tab shuru ho
  };

  var card = document.querySelector('#about .about-card');
  if (!card) return;

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return; // static About hi dikhega

  var textBox = card.querySelector('.about-text');
  var targets = [card.querySelector('.about-avatar')]
    .concat([].slice.call(textBox.children))
    .filter(Boolean);
  var original = targets.map(function (el) { return el.innerHTML; });
  var running = false, ran = false, timers = [], raf = [];

  var SVG = '<svg viewBox="0 0 16 16"><path d="M1 1l5.6 14 2.1-5.7L14.4 7z" fill="COLOR" stroke="#fff" stroke-width="1"/></svg>';

  /* ---------- footer: caption + replay ---------- */
  var foot = document.createElement('div');
  foot.className = 'ab-foot';
  foot.innerHTML = '<span>Assembled live by ' + CONFIG.cursors.length + ' cursors</span>' +
                   '<button type="button" class="ab-replay" aria-label="Replay About animation">↻ Replay</button>';
  card.parentNode.insertBefore(foot, card.nextSibling);
  var btn = foot.querySelector('button');
  btn.addEventListener('click', function () { if (!running) play(); });

  /* ---------- helpers ---------- */
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearAll() { timers.forEach(clearTimeout); raf.forEach(cancelAnimationFrame); timers = []; raf = []; }
  function rel(r) { var c = card.getBoundingClientRect(); return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }; }

  function restore() {
    targets.forEach(function (el, i) {
      el.innerHTML = original[i];
      el.style.minHeight = ''; el.style.minWidth = '';
      el.removeAttribute('data-ab');
    });
    [].forEach.call(card.querySelectorAll('.ab-cursor,.ab-dim'), function (n) { n.remove(); });
    card.classList.remove('ab-building', 'ab-styled', 'ab-show-dim', 'ab-done');
    card.removeAttribute('aria-busy');
  }

  /* text nodes ko khali karke list deta hai — typing me tags (strong, a) bache rehte hain */
  function hollow(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) { nodes.push({ node: n, full: n.nodeValue }); n.nodeValue = ''; }
    return nodes;
  }

  function makeCursor(cfg) {
    var d = document.createElement('div');
    d.className = 'ab-cursor';
    d.innerHTML = SVG.replace('COLOR', cfg.c) + '<span style="background:' + cfg.c + '">' + cfg.n + '</span>';
    card.appendChild(d);
    return d;
  }
  function place(cur, x, y) { cur.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'; }

  /* caret position = text ke last revealed character ke paas */
  function caretXY(nodes, upto, box) {
    for (var i = Math.min(upto, nodes.length - 1); i >= 0; i--) {
      var t = nodes[i].node;
      if (t.nodeValue.length) {
        var r = document.createRange();
        r.setStart(t, t.nodeValue.length); r.setEnd(t, t.nodeValue.length);
        var rc = r.getClientRects();
        if (rc.length) { var q = rel(rc[rc.length - 1]); return { x: q.x, y: q.y + q.h * 0.4 }; }
      }
    }
    var b = rel(box.getBoundingClientRect());
    return { x: b.x + 6, y: b.y + 6 };
  }

  /* ---------- main sequence ---------- */
  function play() {
    running = true; ran = true; btn.disabled = true;
    clearAll(); restore();

    // 1) measure — layout jump na ho isliye min-height/width lock
    targets.forEach(function (el) {
      var r = el.getBoundingClientRect();
      el.style.minHeight = r.height + 'px';
      if (el === targets[0]) el.style.minWidth = r.width + 'px';
    });
    var boxes = targets.map(function (el) { return rel(el.getBoundingClientRect()); });
    var texts = targets.map(function (el) { return hollow(el); });

    card.setAttribute('aria-busy', 'true');
    card.classList.add('ab-building');

    // 2) wireframe pop-in + size labels (staggered)
    targets.forEach(function (el, i) {
      later(function () {
        el.setAttribute('data-ab', '');
        var d = document.createElement('i');
        d.className = 'ab-dim';
        d.textContent = Math.round(boxes[i].w) + ' × ' + Math.round(boxes[i].h);
        el.appendChild(d);
        if (i === 0) d.style.bottom = '-19px';
      }, 120 + i * 140);
    });
    later(function () { card.classList.add('ab-show-dim'); }, 200);

    // 3) cursors: fly in, type, drift
    var cw = card.offsetWidth, ch = card.offsetHeight;
    var cursors = CONFIG.cursors.map(makeCursor);
    var typeStart = 900, lastEnd = 0;

    targets.forEach(function (el, i) {
      var cur = cursors[i % cursors.length];
      var from = [{ x: -30, y: -20 }, { x: cw + 20, y: -10 }, { x: cw / 2, y: ch + 30 }, { x: -20, y: ch }, { x: cw + 10, y: ch / 2 }][i % 5];
      place(cur, from.x, from.y);
      cur.getBoundingClientRect(); // reflow
      cur.style.transition = 'transform ' + (650 + i * 70) + 'ms cubic-bezier(.22,.9,.3,1), opacity .4s';
      later(function () { place(cur, boxes[i].x + 6, boxes[i].y + 4); }, 200 + i * 120);

      var nodes = texts[i];
      var total = nodes.reduce(function (s, n) { return s + n.full.length; }, 0);
      var dur = total ? Math.min(CONFIG.maxTypeMs, Math.max(500, total / CONFIG.charsPerSec * 1000)) : 0;
      var begin = typeStart + i * 180;
      lastEnd = Math.max(lastEnd, begin + dur);

      later(function () {
        cur.style.transition = 'opacity .4s'; // typing ke dauran manual follow
        var t0 = performance.now();
        (function tick(now) {
          var p = dur ? Math.min(1, (now - t0) / dur) : 1;
          var shown = Math.floor(total * p), left = shown, idx = 0;
          for (var k = 0; k < nodes.length; k++) {
            var take = Math.max(0, Math.min(nodes[k].full.length, left));
            nodes[k].node.nodeValue = nodes[k].full.slice(0, take);
            left -= take; if (take) idx = k;
          }
          if (total) { var c = caretXY(nodes, idx, el); place(cur, c.x + 2, c.y); }
          if (p < 1) raf.push(requestAnimationFrame(tick));
        })(t0);
      }, begin);
    });

    // 4) styling pass
    var styleAt = lastEnd + 500;
    later(function () {
      card.classList.add('ab-styled');
      [].forEach.call(card.querySelectorAll('.ab-dim'), function (n) { n.style.opacity = 0; });
      // cursors avatar ke upar "colour" lagane jaate hain, phir ud jaate hain
      var av = boxes[0];
      cursors.forEach(function (cur, i) {
        cur.style.transition = 'transform .7s cubic-bezier(.22,.9,.3,1), opacity .4s';
        place(cur, av.x + av.w * (0.2 + 0.12 * i), av.y + av.h * (0.3 + 0.1 * (i % 3)));
      });
    }, styleAt);

    later(function () {
      cursors.forEach(function (cur, i) {
        cur.style.transition = 'transform .8s ease-in, opacity .5s';
        cur.classList.add('ab-out');
        place(cur, cw + 40 + i * 12, -30 - i * 10);
      });
    }, styleAt + 1100);

    // 5) cleanup
    later(function () {
      [].forEach.call(card.querySelectorAll('.ab-cursor,.ab-dim'), function (n) { n.remove(); });
      targets.forEach(function (el) { el.style.minHeight = ''; el.style.minWidth = ''; el.removeAttribute('data-ab'); });
      card.classList.remove('ab-building', 'ab-show-dim');
      card.classList.add('ab-done');
      card.removeAttribute('aria-busy');
      running = false; btn.disabled = false;
    }, styleAt + 2000);
  }

  /* ---------- trigger: pehli baar jab section dikhe ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !ran) { io.disconnect(); play(); }
      });
    }, { threshold: CONFIG.startThreshold });
    io.observe(card);
  }
})();
