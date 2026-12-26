/* Emerging Sciences: "Line of the day" card. Shows on index.html and focus.html.
   Add or change lines in the Q list below. One line is shown per day (India time). */
(function () {
  var Q = [
    { t: "You are in danger of living a life so comfortable and soft, that you will die without ever realizing your true potential.", a: "David Goggins" },
    { t: "Aaj ka ek chhota round, kal ke bade result ki neev hai.", a: "" },
    { t: "Perfect plan ka intezaar mat karo. Pehla question abhi shuru karo.", a: "" },
    { t: "Consistency beats intensity. 25 focused minutes today beat a big plan for tomorrow.", a: "" },
    { t: "Ghabrana normal hai. Ruk jana optional hai.", a: "" },
    { t: "Har solved question tumhe kal ke tum se thoda aage le jata hai.", a: "" },
     {t: "It’s not that I’m so smart, it’s just that I stay with problems longer.", a:"" }
  ];
  function mount() {
    if (document.getElementById('es-quote')) return;
    var target = document.getElementById('timerCard') || document.getElementById('es-quote-here') || document.getElementById('exams') || document.getElementById('guides');
    if (!target || !target.parentNode) return;
    var day = Math.floor((Date.now() + 19800000) / 864e5);
    var q = Q[day % Q.length];
    if (!document.getElementById('es-quote-css')) {
      var st = document.createElement('style'); st.id = 'es-quote-css';
      st.textContent = '#es-quote{max-width:760px;margin:18px auto;padding:14px 18px;border-left:4px solid var(--blue,#4F8CFF);background:var(--surface,rgba(255,255,255,.04));border-radius:0 var(--radius,14px) var(--radius,14px) 0;box-sizing:border-box}' +
        '#es-quote .q-l{font-size:11px;font-weight:800;letter-spacing:.16em;color:var(--blue,#4F8CFF);margin:0 0 6px}' +
        '#es-quote .q-t{font-size:16px;line-height:1.55;color:var(--text,#fff);margin:0;font-style:italic}' +
        '#es-quote .q-a{font-size:13px;color:var(--text3,#888);margin:6px 0 0}' +
        '@media(max-width:820px){#es-quote{margin:14px 14px}}';
      document.head.appendChild(st);
    }
    var box = document.createElement('div'); box.id = 'es-quote';
    var l = document.createElement('p'); l.className = 'q-l'; l.textContent = 'LINE OF THE DAY';
    var t = document.createElement('p'); t.className = 'q-t'; t.textContent = '\u201C' + q.t + '\u201D';
    box.appendChild(l); box.appendChild(t);
    if (q.a) { var a = document.createElement('p'); a.className = 'q-a'; a.textContent = '\u2014 ' + q.a; box.appendChild(a); }
    target.parentNode.insertBefore(box, target);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
