/* Money math for the sales page. Matches the database's generated columns:
   filament cost is rounded to the cent, profit is sold price minus that. */
(function (root) {
  function num(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : 0;
  }
  function cents(n) { return Math.round(n * 100) / 100; }

  function compute(s) {
    var rollGrams = num(s.rollGrams) || 1000;
    // Multiply before dividing so half cents round the same way the database does.
    var filamentCost = Math.round(num(s.grams) * num(s.rollPrice) * 100 / rollGrams) / 100;
    var profit = cents(num(s.soldFor) - filamentCost);
    var hours = num(s.printHours) + num(s.paintHours);
    return {
      filamentCost: filamentCost,
      profit: profit,
      hours: hours,
      perHour: hours > 0 ? cents(profit / hours) : null
    };
  }

  function money(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return (n < 0 ? '-$' : '$') + Math.abs(Number(n)).toFixed(2);
  }

  var api = { compute: compute, money: money };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Calc = api;
})(this);
