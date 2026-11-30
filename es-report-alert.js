/* =====================================================================
   Emerging Sciences — email alert for mock-test reports (via a Google Form)
   When a student sends a question report, test.html also posts a short copy to your
   Google Form. Google Forms then e-mails you ("new response") — so you know to open
   reports.html. The full report (with screenshot) stays in Firebase / reports.html.

   Nothing here is secret: a Google Form's public submit address is meant to be public.
   Until FORM_URL and every ENTRY value are filled, this file does nothing.
   ===================================================================== */
(function (w) {
  'use strict';

  var FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeMkcSHPLYvgOs-a1qVuYFOzdrAhfbxYQzAbNkIwtSP8KT1jg/formResponse';            // https://docs.google.com/forms/d/e/<FORM-ID>/formResponse
  var ENTRY = {                 // the "entry.123456789" id of each Form question
    mock: 'entry.1530557301',
    qno: 'entry.647170489',
    reason: 'entry.1779752221',
    details: 'entry.1385334022',
    name: 'entry.721820579',
    email: 'entry.1625123210',
    link: 'entry.1408216147'
  };

  function configured() {
    return !!FORM_URL && Object.keys(ENTRY).every(function (k) { return !!ENTRY[k]; });
  }

  function cut(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  /* Fire-and-forget: never throws, never blocks the report. */
  function send(r) {
    try {
      if (!configured() || !r || typeof fetch !== 'function') return;
      var p = new URLSearchParams();
      p.set(ENTRY.mock, cut((r.testTitle || r.testId) + ' (' + r.testId + ')', 300));
      p.set(ENTRY.qno, cut('Q' + r.qNo + (r.section ? ' · ' + r.section : ''), 200));
      p.set(ENTRY.reason, cut(r.reason, 200));
      p.set(ENTRY.details, cut((r.message || '(no details)') + (r.image ? '\n[screenshot attached]' : '') + (r.qText ? '\n\nQuestion: ' + cut(r.qText, 400) : ''), 1500));
      p.set(ENTRY.name, cut(r.name, 120));
      p.set(ENTRY.email, cut(r.email, 160));
      p.set(ENTRY.link, new URL('reports.html', location.href).href);
      fetch(FORM_URL, { method: 'POST', mode: 'no-cors', body: p, keepalive: true }).catch(function () {});
    } catch (e) { /* ignore */ }
  }

  w.ESAlert = { send: send, configured: configured };
})(window);
