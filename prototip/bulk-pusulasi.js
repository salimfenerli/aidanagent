/**
 * BULK PUSULASI — PROTOTIP (15 Ara 2026). main'e GİRMEZ, deploy edilmez.
 * Saf mantık: tartılardan 7 günlük ortalama + karar kuralı. DOM yok.
 * Kural: sayıyı kod hesaplar; metin yalnız kuralın sonucudur (AI yok).
 * 16 yaş kilidi: kalori KISITLAMA önerilmez; hız fazlaysa yalnız "ekleme yapma" denir.
 */
(function (root) {
  'use strict';
  const GUN = 86400000;
  const gunFark = (a, b) => Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / GUN);

  // [bitis-6 .. bitis] araligindaki tartilarin ortalamasi; yoksa null
  function pencereOrt(tartilar, bitis, uzun) {
    const v = (tartilar || []).filter(w => w && w.kg > 0 && w.date)
      .filter(w => { const f = gunFark(bitis, w.date); return f >= 0 && f < (uzun || 7); });
    if (!v.length) return { ort: null, n: 0 };
    return { ort: v.reduce((s, w) => s + w.kg, 0) / v.length, n: v.length };
  }

  // Tek ekrana yetecek sonuc: { durum, ort, onceki, fark, mesaj, eylem }
  function pusula(tartilar, bugun, opts) {
    const o = Object.assign({ minTarti: 3, hedefMin: 0.15, hedefMax: 0.4 }, opts || {});
    const son = pencereOrt(tartilar, bugun);
    const once = pencereOrt(tartilar, (function () { const d = new Date(bugun + 'T12:00:00'); d.setDate(d.getDate() - 7); return d.toISOString().slice(0, 10); })());
    if (son.n < o.minTarti) {
      return { durum: 'veri_yok', ort: son.ort, onceki: once.ort, fark: null,
        mesaj: 'Bu hafta ' + son.n + ' tartı var. Karar için en az ' + o.minTarti + ' lazım — sabah, tuvaletten sonra tart.', eylem: null };
    }
    if (once.n < o.minTarti) {
      return { durum: 'taban', ort: son.ort, onceki: null, fark: null,
        mesaj: 'Haftalık ortalama ' + son.ort.toFixed(1) + ' kg. Kıyaslamak için geçen haftaya da ' + o.minTarti + ' tartı lazım.', eylem: null };
    }
    const fark = +(son.ort - once.ort).toFixed(2);
    let durum, mesaj, eylem = null;
    if (fark < 0) {
      durum = 'dusuyor'; mesaj = 'Haftalık ortalama ' + Math.abs(fark).toFixed(2) + ' kg düştü. Planı tam uygula; 3 hafta böyle giderse doktora kan tahlili için git.';
      eylem = 'plan_tam';
    } else if (fark < o.hedefMin) {
      durum = 'yavas'; mesaj = 'Ortalama +' + fark.toFixed(2) + ' kg — hedefin (' + o.hedefMin + '-' + o.hedefMax + ') altında. Önce planı eksiksiz yediğinden emin ol, sonra akşama 1 yemek kaşığı zeytinyağı (~135 kcal) ekle.';
      eylem = 'yag_ekle';
    } else if (fark <= o.hedefMax) {
      durum = 'iyi'; mesaj = 'Ortalama +' + fark.toFixed(2) + ' kg — tam hedefte. Hiçbir şeyi değiştirme.'; eylem = 'degistirme';
    } else {
      durum = 'hizli'; mesaj = 'Ortalama +' + fark.toFixed(2) + ' kg — hızlı. Ekleme yapma; planı olduğu gibi sürdür.'; eylem = 'ekleme_yapma';
    }
    return { durum, ort: +son.ort.toFixed(2), onceki: +once.ort.toFixed(2), fark, mesaj, eylem };
  }

  // Plana uyum: gunler = [{date, plan:n, yenen:n}] -> son 7 gun yuzde
  function uyum(gunler, bugun) {
    const v = (gunler || []).filter(g => g.plan > 0 && gunFark(bugun, g.date) >= 0 && gunFark(bugun, g.date) < 7);
    if (v.length < 3) return null;
    const p = v.reduce((s, g) => s + g.plan, 0), y = v.reduce((s, g) => s + Math.min(g.yenen, g.plan), 0);
    return Math.round(100 * y / p);
  }

  const API = { pusula, uyum, pencereOrt };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BulkPusulasi = API;
})(typeof window !== 'undefined' ? window : globalThis);
