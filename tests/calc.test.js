const test = require('node:test');
const assert = require('node:assert');
const { compute, money } = require('../admin/calc.js');

const southPark = { grams: 785, rollPrice: 13, rollGrams: 1000, soldFor: 30, printHours: 16.4, paintHours: 1 };

test('South Park sale', () => {
  const r = compute(southPark);
  assert.strictEqual(r.filamentCost, 10.21);
  assert.strictEqual(r.profit, 19.79);
  assert.ok(Math.abs(r.hours - 17.4) < 1e-9);
  assert.strictEqual(r.perHour, 1.14);
});

test('blank hours and grams give no NaN', () => {
  const r = compute({ grams: '', rollPrice: '', rollGrams: '', soldFor: '30', printHours: '', paintHours: '' });
  assert.strictEqual(r.filamentCost, 0);
  assert.strictEqual(r.profit, 30);
  assert.strictEqual(r.perHour, null);
});

test('selling below filament cost is a negative profit', () => {
  assert.strictEqual(compute({ ...southPark, soldFor: 5 }).profit, -5.21);
});

test('money formatting', () => {
  assert.strictEqual(money(19.79), '$19.79');
  assert.strictEqual(money(-5.21), '-$5.21');
  assert.strictEqual(money(null), '—');
});
