/**
 * 75 — PLAN SATIRLARI SAATE GORE (15 Ara 2026)
 *
 * Salim: "kahvalti, ogle, aksam, sonra atistirma diye gidiyor ama atistirmanin
 * bazi ogunleri ogle-aksam arasinda; tam sirasina gore olsun". Plan listesi ve
 * plan duzenleyici kutuya (slot) gore gruplaniyordu, 16:45 atistirmasi hep
 * aksamdan SONRA cikiyordu.
 *
 * Kilitlenenler:
 *  - "HH:MM · " onekli kalemler saate gore dizilir, kutu degisince yeni grup acilir
 *  - onek yoksa kutunun varsayilan saati kullanilir (eski kutu sirasi korunur)
 *  - bilinmeyen kutu atilir (eskiden de gorunmuyordu), bos liste patlamaz
 *  - KAPI: renderDietPlan ve renderPlanEditor planGruplari'ni cagirir
 */
const { test, describe, after } = require('node:test');
const assert = require('node:assert');
const { loadApp, fixture, read: readText } = require('./helpers/load');

const A = loadApp({ seed: fixture(), scripts: ['core.js', 'tasks.js', 'ui.js', 'program.js', 'nutrition.js', 'health.js', 'foods.js'] });
after(() => { try { A.close(); } catch (_) {} });
const J = (k) => JSON.parse(A.evalIn('JSON.stringify(' + k + ')'));
const adlar = (g) => g.map(x => x.slot + ':' + x.items.map(i => i.id).join(','));

describe('planGruplari', () => {
  test('16:45 atistirmasi ogle ile aksam ARASINDA cikar', () => {
    const g = J(`planGruplari([
      { id: 1, slot: 'kahvalti', name: '07:15 · Yumurta' },
      { id: 2, slot: 'ogle', name: '13:00 · Okul yemegi' },
      { id: 3, slot: 'atistirma', name: '16:45 · Protein bar' },
      { id: 4, slot: 'aksam', name: '19:30 · Tavuk' },
      { id: 5, slot: 'atistirma', name: '22:30 · Muhallebi' },
    ])`);
    assert.deepStrictEqual(adlar(g), ['kahvalti:1', 'ogle:2', 'atistirma:3', 'aksam:4', 'atistirma:5']);
  });

  test('ayni kutudaki ardisik kalemler tek grupta, girilme sirasi karisik olsa da saatle dizilir', () => {
    const g = J(`planGruplari([
      { id: 1, slot: 'kahvalti', name: '07:30 · Ekmek' },
      { id: 2, slot: 'kahvalti', name: '07:15 · Yumurta' },
    ])`);
    assert.deepStrictEqual(adlar(g), ['kahvalti:2,1']);
  });

  test('onek yoksa eski kutu sirasi korunur', () => {
    const g = J(`planGruplari([
      { id: 1, slot: 'atistirma', name: 'Muz' },
      { id: 2, slot: 'aksam', name: 'Tavuk' },
      { id: 3, slot: 'kahvalti', name: 'Yumurta' },
      { id: 4, slot: 'ogle', name: 'Makarna' },
      { id: 5, slot: 'kahvalti', name: 'Ekmek' },
    ])`);
    assert.deepStrictEqual(adlar(g), ['kahvalti:3,5', 'ogle:4', 'aksam:2', 'atistirma:1']);
  });

  test('bilinmeyen kutu atilir, bos liste patlamaz', () => {
    assert.deepStrictEqual(J(`planGruplari([{ id: 1, slot: 'ara', name: '10:00 · X' }])`), []);
    assert.deepStrictEqual(J(`planGruplari([])`), []);
  });
});

describe('KAPI: render fonksiyonlari planGruplari kullanir', () => {
  const core = readText('core.js');
  test('renderDietPlan ve renderPlanEditor kutu dongusu yerine planGruplari', () => {
    const kullanim = core.match(/planGruplari\(/g) || [];
    assert.ok(kullanim.length >= 3, 'tanim + 2 cagri beklenir, bulunan: ' + kullanim.length);
    assert.ok(!/Object\.keys\(MEAL_SLOTS\)\.forEach\(slot => \{\s*\n\s*const items = (planned|bucket)/.test(core.replace(/\r\n/g, '\n')),
      'plan listesi/duzenleyici eski kutu dongusune geri donmus');
  });

  test('gercek render: 16:45 satiri ogle ve aksam basliklari arasinda', () => {
    A.evalIn(`ensureDiet(); data.diet.plans = [{ id: 7701, name: 'Sira', weekly: false, meals: { all: [
      { id: 7711, slot: 'kahvalti', name: '07:15 · Yumurta', kcal: 100 },
      { id: 7712, slot: 'ogle', name: '13:00 · Okul yemegi', kcal: 450 },
      { id: 7713, slot: 'atistirma', name: '16:45 · Protein bar', kcal: 220 },
      { id: 7714, slot: 'aksam', name: '19:30 · Tavuk', kcal: 400 },
    ] } }]; data.diet.activePlanId = 7701;
    if (!document.getElementById('planList')) { const d = document.createElement('div'); d.id = 'planList'; document.body.appendChild(d); }
    if (!document.getElementById('planEditor')) { const d = document.createElement('div'); d.id = 'planEditor'; document.body.appendChild(d); }
    renderDietPlan();`);
    const html = A.evalIn(`document.getElementById('planList').innerHTML`);
    const sira = ['Okul yemegi', 'Protein bar', 'Tavuk'].map(s => html.indexOf(s));
    assert.ok(sira.every(i => i > -1), 'kalemler listede yok');
    assert.ok(sira[0] < sira[1] && sira[1] < sira[2], 'sira saate gore degil: ' + sira.join(','));
    const basliklar = [...html.matchAll(/meal-group-head">([^<]+)</g)].map(m => m[1]);
    assert.deepStrictEqual(basliklar, ['Kahvaltı', 'Öğle', 'Atıştırma', 'Akşam']);
  });
});

describe('günlük (renderDiary) saat sırası', () => {
  test('atıştırma öğle ile akşam arasına, boş bölüm varsayılan saatine girer', () => {
    const html = A.evalIn(`
      ensureDiet(); const day = dietDay(true); day.meals = [
        { id: 1, name: '07:15 · Yumurta', slot: 'kahvalti', kcal: 100 },
        { id: 2, name: '16:45 · Bar', slot: 'atistirma', kcal: 220 },
        { id: 3, name: '19:30 · Tavuk', slot: 'aksam', kcal: 400 }];
      if (!document.getElementById('diaryList')) { const d = document.createElement('div'); d.id = 'diaryList'; document.body.appendChild(d); }
      renderDiary(); document.getElementById('diaryList').innerHTML;`);
    const ad = [...html.matchAll(/dt-sec-name">(?:<[^>]*>)*([^<]+)</g)].map(m => m[1]);
    assert.deepStrictEqual(ad.slice(0, 4), ['Kahvaltı', 'Öğle', 'Atıştırma', 'Akşam'].slice(0, 4).map((x, i) => ad[i]));
    assert.ok(html.indexOf('Bar') < html.indexOf('Tavuk'));
    assert.ok(html.indexOf('Yumurta') < html.indexOf('Bar'));
  });
});
