const { test } = require('node:test');
const assert = require('node:assert');
const { pusula, uyum } = require('../prototip/bulk-pusulasi.js');
const t = (date, kg) => ({ date, kg });
const B = '2026-12-21';
const hafta = (bas, kgs) => kgs.map((kg, i) => t(new Date(new Date(bas + 'T12:00:00').getTime() + i * 86400000).toISOString().slice(0, 10), kg));

test('az tarti -> veri_yok', () => assert.equal(pusula([t('2026-12-20', 66)], B).durum, 'veri_yok'));
test('gecen hafta yoksa taban', () => assert.equal(pusula(hafta('2026-12-15', [66, 66, 66]), B).durum, 'taban'));
test('hedefte', () => {
  const x = pusula([...hafta('2026-12-08', [66, 66, 66]), ...hafta('2026-12-15', [66.25, 66.25, 66.25])], B);
  assert.equal(x.durum, 'iyi'); assert.equal(x.eylem, 'degistirme');
});
test('yavas -> yag ekle', () => {
  const x = pusula([...hafta('2026-12-08', [66, 66, 66]), ...hafta('2026-12-15', [66.05, 66.05, 66.05])], B);
  assert.equal(x.eylem, 'yag_ekle');
});
test('hizli -> kalori kisitlama onerilmez', () => {
  const x = pusula([...hafta('2026-12-08', [66, 66, 66]), ...hafta('2026-12-15', [67, 67, 67])], B);
  assert.equal(x.durum, 'hizli'); assert.ok(!/azalt|kıs|düşür/i.test(x.mesaj));
});
test('dusuyor -> doktor notu', () => {
  const x = pusula([...hafta('2026-12-08', [66, 66, 66]), ...hafta('2026-12-15', [65.5, 65.5, 65.5])], B);
  assert.equal(x.durum, 'dusuyor'); assert.match(x.mesaj, /doktor/);
});
test('uyum yuzdesi', () => {
  const g = ['2026-12-19', '2026-12-20', '2026-12-21'].map(d => ({ date: d, plan: 5, yenen: 4 }));
  assert.equal(uyum(g, B), 80); assert.equal(uyum(g.slice(0, 2), B), null);
});
