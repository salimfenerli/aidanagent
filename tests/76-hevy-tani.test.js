/**
 * 76 — HEVY KARTI: EN YENI ANTRENMAN + IPUCU (15 Ara 2026)
 *
 * Salim: "Hevy'e antrenman giriyorum ama uygulamaya dusmuyor". Senkron
 * calisiyordu (hata yok); sebep Hevy'de antrenmanin BITIRILMEMESIYDI — API
 * yalniz kaydedilmis antrenmani verir. Kart artik en yeni antrenman tarihini
 * gosterir; 3+ gun eskiyse Bitir/Kaydet ipucu cikar.
 */
const { test, describe, after } = require('node:test');
const assert = require('node:assert');
const { loadApp, fixture } = require('./helpers/load');

const A = loadApp({ seed: fixture(), scripts: ['core.js', 'tasks.js', 'ui.js', 'program.js', 'nutrition.js', 'health.js', 'foods.js'] });
after(() => { try { A.close(); } catch (_) {} });

const kur = (tarihler, hata) => A.evalIn(`
  data.settings.hevyKey = 'k';
  data.hevy = { workouts: ${JSON.stringify(tarihler.map((d, i) => ({ id: 'w' + i, date: d, title: 'Upper', exercises: [] })))},
    prs: {}, lastSync: Date.now(), lastError: ${hata ? JSON.stringify(hata) : 'null'}, muscles: null, musclesAt: 0 };
  if (!document.getElementById('hevyStatus')) { const d = document.createElement('div'); d.id = 'hevyStatus'; document.body.appendChild(d); }
  renderHevyStatus();
  document.getElementById('hevyStatus').innerHTML;
`);
const gun = (n) => A.evalIn(`shiftDateStr(today(), ${-n})`);

describe('Hevy durum karti', () => {
  test('en yeni antrenman tarihi gorunur', () => {
    const h = kur([gun(1)]);
    assert.match(h, /en yeni antrenman/);
  });
  test('3+ gun eskiyse Bitir/Kaydet ipucu cikar', () => {
    const h = kur([gun(10), gun(12)]);
    assert.match(h, /hevy-ipucu/);
    assert.match(h, /<b>Bitir<\/b>/);
  });
  test('taze antrenman varken ipucu YOK', () => {
    const h = kur([gun(2)]);
    assert.ok(!/hevy-ipucu/.test(h));
  });
  test('hata varsa hata gorunur, ipucu karismaz', () => {
    const h = kur([gun(20)], 'Hevy anahtarı kabul edilmedi');
    assert.match(h, /Son deneme başarısız/);
    assert.ok(!/hevy-ipucu/.test(h));
  });
  test('antrenman yokken patlamaz', () => {
    const h = kur([]);
    assert.match(h, /Bağlı/);
    assert.ok(!/hevy-ipucu/.test(h));
  });
});
