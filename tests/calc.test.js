const test = require('node:test');
const assert = require('node:assert');
const { compute, money } = require('../admin/calc.js');

const southPark = { grams: 785, rollPrice: 13, rollGrams: 1000, price: 30, printHours: 16.4, paintHours: 1 };

test('South Park sale', () => {
  const r = compute(southPark);
  assert.strictEqual(r.filamentCost, 10.21);
  assert.strictEqual(r.profit, 19.79);
  assert.ok(Math.abs(r.hours - 17.4) < 1e-9);
  assert.strictEqual(r.perHour, 1.14);
});

test('blank hours and grams give no NaN', () => {
  const r = compute({ grams: '', rollPrice: '', rollGrams: '', price: '30', printHours: '', paintHours: '' });
  assert.strictEqual(r.filamentCost, 0);
  assert.strictEqual(r.profit, 30);
  assert.strictEqual(r.perHour, null);
});

test('selling below filament cost is a negative profit', () => {
  assert.strictEqual(compute({ ...southPark, price: 5 }).profit, -5.21);
});

test('money formatting', () => {
  assert.strictEqual(money(19.79), '$19.79');
  assert.strictEqual(money(-5.21), '-$5.21');
  assert.strictEqual(money(null), '—');
});

test('no discount means sold for the price', () => {
  assert.strictEqual(compute(southPark).soldFor, 30);
});

test('friend discount comes off the price before profit', () => {
  const r = compute({ ...southPark, discountPct: 25 });
  assert.strictEqual(r.soldFor, 22.5);
  assert.strictEqual(r.profit, 12.29);
});

test('100 percent off is free, so the filament is a loss', () => {
  const r = compute({ ...southPark, discountPct: '100' });
  assert.strictEqual(r.soldFor, 0);
  assert.strictEqual(r.profit, -10.21);
});

test('half a cent rounds up like the database', () => {
  assert.strictEqual(compute({ price: 10.10, discountPct: 25 }).soldFor, 7.58);
});

test('a discount outside 0 to 100 is held to that range', () => {
  assert.strictEqual(compute({ price: 30, discountPct: 250 }).soldFor, 0);
  assert.strictEqual(compute({ price: 30, discountPct: -5 }).soldFor, 30);
});
