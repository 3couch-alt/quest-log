const test = require('node:test');
const assert = require('node:assert');
const Order = require('../admin/order.js');

test('between: halfway, top, bottom, empty list', () => {
  assert.strictEqual(Order.between(1, 2), 1.5);
  assert.strictEqual(Order.between(null, 5), 4);
  assert.strictEqual(Order.between(5, null), 6);
  assert.strictEqual(Order.between(null, null), 0);
});

test('tooClose only when both neighbours exist and almost touch', () => {
  assert.strictEqual(Order.tooClose(1, 1.0000001), true);
  assert.strictEqual(Order.tooClose(1, 2), false);
  assert.strictEqual(Order.tooClose(null, 2), false);
  assert.strictEqual(Order.tooClose(2, null), false);
});

test('renumber gives 1..n in the given order', () => {
  assert.deepStrictEqual(Order.renumber(['a', 'b']), [{ id: 'a', sort_order: 1 }, { id: 'b', sort_order: 2 }]);
});

test('owed: blank quote is unknown, overpaid is negative, cents are exact', () => {
  assert.strictEqual(Order.owed(60, 20), 40);
  assert.strictEqual(Order.owed('', 20), null);
  assert.strictEqual(Order.owed(null, 0), null);
  assert.strictEqual(Order.owed(10, 25), -15);
  assert.strictEqual(Order.owed('19.99', '0.01'), 19.98);
  assert.strictEqual(Order.owed(30, ''), 30);
});

test('rank puts high first; unknown counts as medium', () => {
  assert.deepStrictEqual(['low', 'high', 'medium', 'odd'].map(Order.rank), [2, 0, 1, 1]);
});

test('sortRows by priority works both ways and does not touch the input', () => {
  const rows = [{ id: 1, priority: 'low' }, { id: 2, priority: 'high' }, { id: 3, priority: 'medium' }];
  const copy = rows.slice();
  assert.deepStrictEqual(Order.sortRows(rows, 'priority', 1).map(r => r.id), [2, 3, 1]);
  assert.deepStrictEqual(Order.sortRows(rows, 'priority', -1).map(r => r.id), [1, 3, 2]);
  assert.deepStrictEqual(rows, copy);
});

test('sortRows keeps blanks last in both directions and is stable', () => {
  const rows = [
    { id: 1, needed_by: null }, { id: 2, needed_by: '2026-12-20' },
    { id: 3, needed_by: '2026-12-01' }, { id: 4, needed_by: null }
  ];
  assert.deepStrictEqual(Order.sortRows(rows, 'needed_by', 1).map(r => r.id), [3, 2, 1, 4]);
  assert.deepStrictEqual(Order.sortRows(rows, 'needed_by', -1).map(r => r.id), [2, 3, 1, 4]);
});

test('sortRows sorts text without caring about case and numbers as numbers', () => {
  const names = [{ id: 1, name: 'bob' }, { id: 2, name: 'Alice' }];
  assert.deepStrictEqual(Order.sortRows(names, 'name', 1).map(r => r.id), [2, 1]);
  const prices = [{ id: 1, quoted_price: '100.00' }, { id: 2, quoted_price: '9.50' }];
  assert.deepStrictEqual(Order.sortRows(prices, 'quoted_price', 1).map(r => r.id), [2, 1]);
});

test('sortRows sorts status by the order work moves through, quantity as a number', () => {
  const rows = [{ id: 1, status: 'ready' }, { id: 2, status: 'new' }, { id: 3, status: 'printing' }, { id: 4, status: 'canceled' }];
  assert.deepStrictEqual(Order.sortRows(rows, 'status', 1).map(r => r.id), [2, 3, 1, 4]);
  const qty = [{ id: 1, quantity: 10 }, { id: 2, quantity: 2 }];
  assert.deepStrictEqual(Order.sortRows(qty, 'quantity', 1).map(r => r.id), [2, 1]);
});

test('payment badge is worked out from quoted and paid, not from the work status', () => {
  assert.strictEqual(Order.payment(null, 0), 'none');
  assert.strictEqual(Order.payment('', 20), 'none');
  assert.strictEqual(Order.payment(60, 0), 'unpaid');
  assert.strictEqual(Order.payment(60, 20), 'partial');
  assert.strictEqual(Order.payment(60, 60), 'paid');
  assert.strictEqual(Order.payment(60, 75), 'over');
  assert.strictEqual(Order.payment('19.99', '19.99'), 'paid');
  assert.strictEqual(Order.payment(0, 0), 'paid');
});

test('dueState: overdue, soon (within 7 days), later, none', () => {
  assert.strictEqual(Order.dueState('2026-12-11', '2026-12-12'), 'late');
  assert.strictEqual(Order.dueState('2026-12-12', '2026-12-12'), 'soon');
  assert.strictEqual(Order.dueState('2026-12-19', '2026-12-12'), 'soon');
  assert.strictEqual(Order.dueState('2026-12-20', '2026-12-12'), 'later');
  assert.strictEqual(Order.dueState(null, '2026-12-12'), 'none');
  assert.strictEqual(Order.dueState('', '2026-12-12'), 'none');
});

test('daysFrom counts whole days between two dates, across a month end', () => {
  assert.strictEqual(Order.daysFrom('2026-12-12', '2026-12-31'), 19);
  assert.strictEqual(Order.daysFrom('2026-12-31', '2027-01-01'), 1);
  assert.strictEqual(Order.daysFrom('2026-12-12', '2026-12-10'), -2);
});

test('orderLabel pads the order number', () => {
  assert.strictEqual(Order.orderLabel(7), 'JCY-007');
  assert.strictEqual(Order.orderLabel(1234), 'JCY-1234');
  assert.strictEqual(Order.orderLabel(null), '');
});

test('csv quotes commas, quotes and newlines, and defuses spreadsheet formulas', () => {
  const out = Order.toCsv([{ a: 'x,y', b: 'say "hi"', c: 'line\nbreak', d: null }, { a: '=SUM(1)', b: '+1', c: '-2', d: 5 }]);
  assert.strictEqual(out, 'a,b,c,d\r\n"x,y","say ""hi""","line\nbreak",\r\n\'=SUM(1),\'+1,\'-2,5');
  assert.strictEqual(Order.toCsv([]), '');
});
