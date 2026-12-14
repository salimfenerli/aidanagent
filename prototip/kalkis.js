/**
 * KALKIŞ + YATIŞ SAATİ — PROTOTİP (main'e girmez). Saf mantık.
 * Okul başlangıcından hazırlık süresini düşer; uyku hedefinden yatış saatini çıkarır.
 * Çıktı iPhone Kısayol bağlantısına gider: shortcuts://run-shortcut?name=Aidan%20Alarm&input=text&text=06:45
 */
(function (root) {
  'use strict';
  const dk = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const hhmm = (n) => { n = ((n % 1440) + 1440) % 1440; return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };

  // gunIdx: JS gunu (0=Pazar). Okul yoksa duzen.kalk (hafta sonu serbest).
  function kalkis(duzen, gunIdx, hazirlikDk) {
    const hz = hazirlikDk == null ? 90 : hazirlikDk;
    const okul = duzen && duzen.okul && duzen.okul[gunIdx];
    const bas = okul && dk(okul.bas);
    if (bas == null) return { saat: (duzen && duzen.kalk) || '08:30', neden: 'okul yok — varsayılan' };
    return { saat: hhmm(bas - hz), neden: 'okul ' + okul.bas + ' − ' + hz + ' dk hazırlık' };
  }
  function yatis(kalkSaat, hedefSaat) {
    const k = dk(kalkSaat); if (k == null) return null;
    return hhmm(k - Math.round((hedefSaat || 8) * 60));
  }
  function kisayolUrl(saat) {
    return 'shortcuts://run-shortcut?name=' + encodeURIComponent('Aidan Alarm') + '&input=text&text=' + encodeURIComponent(saat);
  }
  const API = { kalkis, yatis, kisayolUrl };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.AidanKalkis = API;
})(typeof window !== 'undefined' ? window : globalThis);
