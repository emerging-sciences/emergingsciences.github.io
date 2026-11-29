/* =====================================================================
   Emerging Sciences — shared Firebase helper for MOCK-TEST REPORTS
   Used by:  test.html  (student: "Report question")
             reports.html (owner: inbox of all reports)

   ONE-TIME SETUP
   Paste the SAME firebaseConfig you already use for lecture comments
   (it is in comments.js) into CONFIG below. It is public web config, not a secret.
   Until it is filled, test.html still works; the Report button just says
   "reporting is not set up yet".
   ===================================================================== */
(function (w) {
  'use strict';

  var CONFIG = {
     apiKey: "AIzaSyBNnO1fVE_q1RcSu4kfGDdbevZ-bBe_M38",
  authDomain: "emerging-sciences-msc.firebaseapp.com",
  projectId: "emerging-sciences-msc",
  storageBucket: "emerging-sciences-msc.firebasestorage.app",
  messagingSenderId: "948669837260",
  appId: "1:948669837260:web:ea42ca7c4af42853dab769"
};
  var VER = '10.12.2';
  var BASE = 'https://www.gstatic.com/firebasejs/' + VER + '/';
  var COLL = 'mockReports';
  var boot = null, auth = null, db = null;

  function configured() { return !!(CONFIG.apiKey && CONFIG.projectId); }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var old = document.querySelector('script[data-esfb="' + src + '"]');
      if (old) {
        if (old.getAttribute('data-done')) return res();
        old.addEventListener('load', function () { res(); });
        old.addEventListener('error', function () { rej(new Error('LOAD')); });
        return;
      }
      var s = document.createElement('script');
      s.src = src; s.async = true; s.setAttribute('data-esfb', src);
      s.onload = function () { s.setAttribute('data-done', '1'); res(); };
      s.onerror = function () { s.remove(); rej(new Error('LOAD')); };
      document.head.appendChild(s);
    });
  }

  /* Loads the Firebase SDK once (on demand). */
  function init() {
    if (boot) return boot;
    if (!configured()) return Promise.reject(new Error('NO_CONFIG'));
    var p = loadScript(BASE + 'firebase-app-compat.js')
      .then(function () {
        return Promise.all([
          loadScript(BASE + 'firebase-auth-compat.js'),
          loadScript(BASE + 'firebase-firestore-compat.js')
        ]);
      })
      .then(function () {
        var fb = w.firebase;
        if (!fb) throw new Error('LOAD');
        if (!fb.apps.length) fb.initializeApp(CONFIG);
        auth = fb.auth();
        db = fb.firestore();
        /* wait until Firebase has restored the saved sign-in (if any) */
        return new Promise(function (res) {
          var off = auth.onAuthStateChanged(function () { try { off(); } catch (e) {} res(); });
        });
      });
    boot = p;
    p.catch(function () { boot = null; });
    return p;
  }

  /* Resolves with the CURRENT signed-in user (or null) every time it is called. */
  function ready() {
    return init().then(function () { return auth.currentUser || null; });
  }

  function signIn() {
    return init().then(function () {
      var prov = new w.firebase.auth.GoogleAuthProvider();
      return auth.signInWithPopup(prov).then(function (r) { return r.user; });
    });
  }

  function signOut() { return init().then(function () { return auth.signOut(); }); }

  function user() { return auth ? auth.currentUser : null; }

  function onAuth(cb) {
    return init().then(function () { return auth.onAuthStateChanged(cb); });
  }

  /* Adds one report. Rejects with Error('TIMEOUT') if the network does not answer in 20 s. */
  function addReport(data) {
    return init().then(function () {
      var d = Object.assign({}, data, { ts: w.firebase.firestore.FieldValue.serverTimestamp() });
      var req = db.collection(COLL).add(d);
      var t = new Promise(function (_, rej) { setTimeout(function () { rej(new Error('TIMEOUT')); }, 20000); });
      return Promise.race([req, t]);
    });
  }

  w.ESFB = {
    COLL: COLL,
    configured: configured,
    ready: ready,
    signIn: signIn,
    signOut: signOut,
    user: user,
    onAuth: onAuth,
    addReport: addReport,
    db: function () { return db; },
    fb: function () { return w.firebase; }
  };
})(window);
