/* Order logic for the orders page: where a dragged row goes, how rows sort,
   and what is still owed. No page or database code in here, so it can be tested. */
(function (root) {
  function num(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : null;
  }

  // Position for a row dropped between two neighbours (null = no neighbour that side).
  function between(prev, next) {
    if (prev === null && next === null) return 0;
    if (prev === null) return next - 1;
    if (next === null) return prev + 1;
    return (prev + next) / 2;
  }

  function tooClose(prev, next) {
    return prev !== null && next !== null && next - prev < 1e-6;
  }

  function renumber(ids) {
    return ids.map(function (id, i) { return { id: id, sort_order: i + 1 }; });
  }

  // Quoted minus paid, in cents. Unknown while there is no quote.
  function owed(quoted, paid) {
    var q = num(quoted);
    if (q === null) return null;
    return Math.round((Math.round(q * 100) - Math.round((num(paid) || 0) * 100))) / 100;
  }

  var RANKS = { high: 0, medium: 1, low: 2 };
  function rank(priority) {
    return Object.prototype.hasOwnProperty.call(RANKS, priority) ? RANKS[priority] : 1;
  }

  var NUMERIC = { sort_order: 1, quoted_price: 1, paid_amount: 1, quantity: 1 };
  var STATUS_ORDER = ['new', 'quoted', 'printing', 'ready', 'paid'];

  function value(row, key) {
    var v = row[key];
    if (v === null || v === undefined || v === '') return null;
    if (key === 'priority') return rank(v);
    if (key === 'status') { var at = STATUS_ORDER.indexOf(v); return at < 0 ? STATUS_ORDER.length : at; }
    if (NUMERIC[key]) return num(v);
    return String(v).toLowerCase();
  }

  // New array; blanks always last, whichever way it sorts; ties keep their order.
  function sortRows(rows, key, dir) {
    var sign = dir < 0 ? -1 : 1;
    return rows
      .map(function (row, i) { return { row: row, i: i, v: value(row, key) }; })
      .sort(function (a, b) {
        if (a.v === null && b.v === null) return a.i - b.i;
        if (a.v === null) return 1;
        if (b.v === null) return -1;
        if (a.v < b.v) return -sign;
        if (a.v > b.v) return sign;
        return a.i - b.i;
      })
      .map(function (x) { return x.row; });
  }

  var api = { between: between, tooClose: tooClose, renumber: renumber, owed: owed, rank: rank, sortRows: sortRows };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Order = api;
})(this);
