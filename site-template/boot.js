/* Theme + accent colour: runs before first paint so there is no flash. No inline scripts needed (CSP). */
(function () {
  'use strict';
  var S = window.SITE || {}, root = document.documentElement, HEX = /^#[0-9a-fA-F]{6}$/;
  var BG = { dark: '#0b0e14', light: '#f6f7fb' };
  function lum(h) {
    var c = [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mix(h, t, p) {
    var o = '#';
    for (var i = 1; i < 7; i += 2) { var v = parseInt(h.substr(i, 2), 16); v = Math.round(v + (t - v) * p); o += ('0' + v.toString(16)).slice(-2); }
    return o;
  }
  function apply(theme) {
    theme = theme === 'light' ? 'light' : 'dark';
    var acc = HEX.test(S.accent || '') ? S.accent : '#4F8CFF';
    root.setAttribute('data-theme', theme);
    root.style.setProperty('--accent', acc);
    root.style.setProperty('--on-accent', ratio(acc, '#ffffff') >= ratio(acc, '#0b0e14') ? '#ffffff' : '#0b0e14');
    var t = acc, k = 0;                         // accent used as TEXT must stay readable on the page background
    while (ratio(t, BG[theme]) < 4.5 && k < 24) { t = mix(t, theme === 'dark' ? 255 : 0, 0.08); k++; }
    root.style.setProperty('--accent-text', t);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', BG[theme]);
    return theme;
  }
  var saved = null;
  try { saved = localStorage.getItem('site-theme'); } catch (e) {}
  window.SiteBoot = {
    apply: apply,
    toggle: function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      apply(next); try { localStorage.setItem('site-theme', next); } catch (e) {}
    }
  };
  apply(saved === 'light' || saved === 'dark' ? saved : S.theme);
})();
