const { test } = require('node:test');
const assert = require('node:assert');
const { kalkis, yatis, kisayolUrl } = require('../prototip/kalkis.js');
const d = { kalk: '07:00', okul: { 1: { bas: '09:00', bit: '17:00' } } };
test('okul gunu: baslangic - hazirlik', () => assert.equal(kalkis(d, 1, 90).saat, '07:30'));
test('okul yok -> varsayilan kalk', () => assert.equal(kalkis(d, 0).saat, '07:00'));
test('yatis = kalkis - uyku hedefi', () => { assert.equal(yatis('07:30', 8), '23:30'); assert.equal(yatis('06:00', 9), '21:00'); });
test('kisayol url kodlanir', () => assert.equal(kisayolUrl('07:30'), 'shortcuts://run-shortcut?name=Aidan%20Alarm&input=text&text=07%3A30'));
