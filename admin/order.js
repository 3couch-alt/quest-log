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
  var STATUS_ORDER = ['new', 'quoted', 'approved', 'printing', 'ready', 'waiting', 'hold', 'done', 'canceled'];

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

  // none = no quote yet; paid / over = covered / paid more than quoted.
  function payment(quoted, paid) {
    var q = num(quoted);
    if (q === null) return 'none';
    var due = Math.round(q * 100), got = Math.round((num(paid) || 0) * 100);
    if (got > due) return 'over';
    if (got === due) return 'paid';
    return got === 0 ? 'unpaid' : 'partial';
  }

  // Whole days from one YYYY-MM-DD date to another (negative if it is earlier).
  function daysFrom(from, to) {
    function t(d) { var p = d.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
    return Math.round((t(to) - t(from)) / 86400000);
  }

  // late = past due, soon = due within 7 days (today counts), later, or none.
  function dueState(due, today) {
    if (!due) return 'none';
    var days = daysFrom(today, due);
    return days < 0 ? 'late' : days <= 7 ? 'soon' : 'later';
  }

  function orderLabel(n) {
    if (n === null || n === undefined || n === '') return '';
    return 'JCY-' + String(n).padStart(3, '0');
  }

  // Spreadsheet text for a backup file. A cell starting with = + - @ would be run as a
  // formula when opened, so text like that gets a leading apostrophe (numbers are left alone).
  function toCsv(rows) {
    if (!rows.length) return '';
    var cols = Object.keys(rows[0]);
    function cell(v) {
      if (v === null || v === undefined) return '';
      var text = String(v);
      if (typeof v === 'string' && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
      return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
    }
    return [cols.join(',')].concat(rows.map(function (r) {
      return cols.map(function (c) { return cell(r[c]); }).join(',');
    })).join('\r\n');
  }

  var api = { between: between, tooClose: tooClose, renumber: renumber, owed: owed, rank: rank, sortRows: sortRows,
    payment: payment, daysFrom: daysFrom, dueState: dueState, orderLabel: orderLabel, toCsv: toCsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Order = api;
})(this);
