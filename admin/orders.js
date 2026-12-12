(function () {
  var db = Shop.db, el = Shop.el, say = Shop.say;
  var table = document.getElementById('orders');
  var status = document.getElementById('status');
  var filter = document.getElementById('filter');
  var search = document.getElementById('search');
  var note = document.getElementById('sortNote');
  var empty = document.getElementById('empty');
  var viewActive = document.getElementById('viewActive');
  var viewDone = document.getElementById('viewDone');
  var addBox = document.getElementById('addBox');
  var form = document.getElementById('orderForm');

  var STATUSES = ['new', 'quoted', 'printing', 'ready', 'paid'];
  var PRIORITIES = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']];
  var TYPES = [['', '—'], ['masks', 'Masks'], ['figures', 'Figures'], ['painted', 'Painted'], ['custom', 'Custom'],
    ['wall', 'Wall art'], ['home', 'Home'], ['decor', 'Decor'], ['props', 'Props'], ['other', 'Other']];
  var FINISHES = ['', 'Bare filament (any color)', 'Hand-painted', 'Not sure yet'];
  var HEAD = [
    ['name', 'Customer', 'sticky'], ['item', 'Item'], ['quantity', 'Qty'], ['priority', 'Priority'],
    ['status', 'Status'], ['needed_by', 'Due'], ['quoted_price', 'Quoted'], ['paid_amount', 'Paid'],
    [null, 'Owed'], ['created_at', 'Ordered'], ['phone', 'Phone'], ['email', 'Email'],
    ['category', 'Type'], ['finish', 'Finish'], [null, 'Notes'], [null, '']
  ];

  var all = [];
  var view = 'active';   // 'active' orders, or 'done' (completed) ones
  var sort = defaultSort();
  var sortable = null;

  // Active orders sit in the order you dragged them; completed ones, newest first.
  function defaultSort() { return view === 'done' ? { key: 'completed_at', dir: -1 } : { key: 'sort_order', dir: 1 }; }
  function isDefault() { return sort.key === defaultSort().key && sort.dir === defaultSort().dir; }
  function setView(next) {
    view = next;
    sort = defaultSort();
    say(status, '');
    draw();
  }

  function byId(id) {
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function localDate(iso) {
    var d = new Date(iso);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function options(list, current) {
    var items = list.map(function (o) { return Array.isArray(o) ? o : [o, o === '' ? '—' : o]; });
    if (current && !items.some(function (o) { return o[0] === current; })) items.push([current, current]);
    return items.map(function (o) { return el('option', { value: o[0], text: o[1] }); });
  }

  // ---- saving one cell -------------------------------------------------

  // Turns what was typed into what the database stores, or says no (undefined).
  var PARSE = {
    text: function (v) { return v.trim() === '' ? null : v.trim(); },
    required: function (v) { return v.trim() === '' ? undefined : v.trim(); },
    quantity: function (v) {
      var n = parseInt(v, 10);
      return n >= 1 && n <= 100 ? n : undefined;
    },
    money: function (v) {
      if (v.trim() === '') return null;
      var n = parseFloat(v);
      return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : undefined;
    },
    paid: function (v) {
      if (v.trim() === '') return 0;
      return PARSE.money(v);
    },
    date: function (v) { return v === '' ? null : v; },
    ordered: function (v) { return v === '' ? undefined : new Date(v + 'T12:00:00').toISOString(); }
  };

  function show(q, key) {
    var v = q[key];
    if (key === 'created_at') return localDate(v);
    return v === null || v === undefined ? '' : String(v);
  }

  function save(q, key, value, back) {
    var patch = {};
    patch[key] = value;
    return db.from('print_requests').update(patch).eq('id', q.id).then(function (r) {
      if (r.error) {
        say(status, r.error.message, true);
        if (back) back();
        return false;
      }
      q[key] = value;
      say(status, 'Saved.');
      refreshRow(q);
      totals(visible());
      return true;
    });
  }

  // A cell that saves itself when changed. `parse` is one of PARSE, or null for a select.
  function editable(q, key, label, node, parse) {
    function back() { node.value = show(q, key); }
    back();
    node.setAttribute('aria-label', label + ' for ' + q.name);
    node.addEventListener('change', function () {
      var value = parse ? parse(node.value) : (node.value === '' ? null : node.value);
      if (value === undefined) {
        say(status, 'That value isn’t allowed for ' + label.toLowerCase() + '.', true);
        return back();
      }
      save(q, key, value, back).then(function (ok) {
        if (ok && key === 'priority') node.closest('tbody').setAttribute('data-priority', value);
        if (ok && key === 'status') draw();
      });
    });
    return el('td', {}, [node]);
  }

  function input(type, extra) {
    var props = { type: type };
    Object.keys(extra || {}).forEach(function (k) { props[k] = extra[k]; });
    return el('input', props);
  }

  function owedText(q) {
    var owed = Order.owed(q.quoted_price, q.paid_amount);
    return owed === null ? '—' : Calc.money(owed);
  }

  function refreshRow(q) {
    var body = table.querySelector('tbody[data-id="' + q.id + '"]');
    if (!body) return;
    var cell = body.querySelector('.owed');
    var owed = Order.owed(q.quoted_price, q.paid_amount);
    cell.textContent = owedText(q);
    cell.className = 'owed' + (owed !== null && owed < 0 ? ' loss' : '');
    cell.title = owed !== null && owed < 0 ? 'Paid more than quoted' : '';
  }

  // ---- one order = one <tbody> (the row, plus a hidden notes row) -------

  function row(q) {
    var priority = el('select', { class: 'priority' }, options(PRIORITIES));
    var type = el('select', {}, options(TYPES, q.category));
    var finish = el('select', {}, options(FINISHES, q.finish));
    var statusSelect = el('select', {}, STATUSES.map(function (s) { return el('option', { value: s, text: s }); }));
    var notes = el('textarea', { maxlength: '3000', rows: '3', 'aria-label': 'Notes for ' + q.name });
    notes.value = q.details || '';
    notes.addEventListener('change', function () {
      save(q, 'details', PARSE.text(notes.value), function () { notes.value = q.details || ''; });
    });
    var notesRow = el('tr', { class: 'notes-row' }, [
      el('td', { colspan: String(HEAD.length + 1) }, [el('label', { text: 'Notes' }), notes])
    ]);
    notesRow.hidden = true; // the button shows a dot when there is something in it
    var toggle = el('button', {
      class: 'btn line small', type: 'button', text: q.details ? 'Notes •' : 'Notes',
      'aria-expanded': String(!notesRow.hidden)
    });
    toggle.addEventListener('click', function () {
      notesRow.hidden = !notesRow.hidden;
      toggle.setAttribute('aria-expanded', String(!notesRow.hidden));
    });

    var grip = el('td', { class: 'grip', title: 'Drag to move', 'aria-label': 'Drag to move' }, [el('span', { text: '⠿' })]);
    var customer = editable(q, 'name', 'Customer', input('text', { maxlength: '80', required: '' }), PARSE.required);
    customer.className = 'sticky';
    var owed = el('td', { class: 'owed' });

    var finished = !!q.completed_at;
    var actions = el('td', { class: 'row-actions' }, [
      finished ? el('span', { class: 'done-on', text: 'Done ' + new Date(q.completed_at).toLocaleDateString() }) : null,
      finished
        ? el('button', { class: 'btn small', type: 'button', text: 'Reopen', onclick: function () { moveTo(q, null); } })
        : el('button', { class: 'btn small', type: 'button', text: 'Complete', onclick: function () { moveTo(q, new Date().toISOString()); } }),
      finished || q.status === 'paid' ? null : el('a', {
        class: 'btn line small', href: 'sales.html?request=' + encodeURIComponent(q.id), text: 'Mark sold'
      }),
      el('button', {
        class: 'btn line small', type: 'button', text: 'Delete',
        onclick: function () { remove(q); }
      })
    ]);

    var main = el('tr', {}, [
      grip,
      customer,
      editable(q, 'item', 'Item', input('text', { maxlength: '120' }), PARSE.text),
      editable(q, 'quantity', 'Quantity', input('number', { min: '1', max: '100', step: '1', inputmode: 'numeric' }), PARSE.quantity),
      editable(q, 'priority', 'Priority', priority, null),
      editable(q, 'status', 'Status', statusSelect, null),
      editable(q, 'needed_by', 'Due date', input('date'), PARSE.date),
      editable(q, 'quoted_price', 'Quoted price', input('number', { min: '0', step: '0.01', inputmode: 'decimal' }), PARSE.money),
      editable(q, 'paid_amount', 'Paid so far', input('number', { min: '0', step: '0.01', inputmode: 'decimal' }), PARSE.paid),
      owed,
      editable(q, 'created_at', 'Date ordered', input('date'), PARSE.ordered),
      editable(q, 'phone', 'Phone', input('tel', { maxlength: '30' }), PARSE.text),
      editable(q, 'email', 'Email', input('email', { maxlength: '120' }), PARSE.text),
      editable(q, 'category', 'Type', type, null),
      editable(q, 'finish', 'Finish', finish, null),
      el('td', {}, [toggle]),
      actions
    ]);

    var body = el('tbody', { 'data-id': q.id, 'data-priority': q.priority, 'data-status': q.status }, [main, notesRow]);
    return body;
  }

  // ---- what shows ------------------------------------------------------

  function visible() {
    var want = filter.value;
    var text = search.value.trim().toLowerCase();
    var rows = all.filter(function (q) {
      if (view === 'done' ? !q.completed_at : q.completed_at) return false;
      return want === 'all' || q.status === want;
    });
    if (text) {
      rows = rows.filter(function (q) {
        return [q.name, q.item, q.phone, q.email, q.details].join(' ').toLowerCase().indexOf(text) !== -1;
      });
    }
    return Order.sortRows(rows, sort.key, sort.dir);
  }

  function totals(rows) {
    var quoted = 0, paid = 0, owed = 0;
    rows.forEach(function (q) {
      if (q.quoted_price !== null && q.quoted_price !== undefined) quoted += Number(q.quoted_price);
      paid += Number(q.paid_amount) || 0;
      var o = Order.owed(q.quoted_price, q.paid_amount);
      if (o !== null) owed += o;
    });
    document.getElementById('totalCount').textContent = String(rows.length);
    document.getElementById('totalQuoted').textContent = Calc.money(Math.round(quoted * 100) / 100);
    document.getElementById('totalPaid').textContent = Calc.money(Math.round(paid * 100) / 100);
    document.getElementById('totalOwed').textContent = Calc.money(Math.round(owed * 100) / 100);
  }

  function drawHead() {
    var head = table.querySelector('thead');
    var tr = el('tr', {}, [el('th', { class: 'grip-head' }, [
      el('button', {
        class: 'sort', type: 'button', title: 'Back to my order', 'aria-label': 'Back to my order', text: '#',
        onclick: function () { sort = defaultSort(); draw(); }
      })
    ])].concat(HEAD.map(function (h) {
      var th = el('th', { scope: 'col', class: h[2] || '' });
      if (!h[0]) {
        th.textContent = h[1];
        return th;
      }
      var active = sort.key === h[0];
      th.setAttribute('aria-sort', active ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none');
      th.appendChild(el('button', {
        class: 'sort', type: 'button',
        text: h[1] + (active ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''),
        onclick: function () {
          sort = sort.key === h[0] ? { key: h[0], dir: -sort.dir } : { key: h[0], dir: 1 };
          draw();
        }
      }));
      return th;
    })));
    head.replaceChildren(tr);
  }

  function draw() {
    var rows = visible();
    var mine = view === 'active' && isDefault();
    drawHead();
    var countDone = all.filter(function (q) { return q.completed_at; }).length;
    document.getElementById('countActive').textContent = String(all.length - countDone);
    document.getElementById('countDone').textContent = String(countDone);
    viewActive.setAttribute('aria-pressed', String(view === 'active'));
    viewDone.setAttribute('aria-pressed', String(view === 'done'));
    document.getElementById('filterBox').hidden = view === 'done';
    addBox.hidden = view === 'done';
    Array.prototype.forEach.call(table.querySelectorAll('tbody'), function (b) { b.remove(); });
    rows.forEach(function (q) { table.appendChild(row(q)); });
    rows.forEach(refreshRow);
    table.classList.toggle('locked', !mine);
    if (sortable) sortable.option('disabled', !mine);
    note.hidden = isDefault();
    if (!isDefault()) {
      var label = HEAD.filter(function (h) { return h[0] === sort.key; })[0];
      note.replaceChildren(
        document.createTextNode('Sorted by ' + (label ? label[1].toLowerCase() : 'date completed') + (view === 'active' ? ', so dragging is off. ' : '. ')),
        el('button', {
          class: 'btn line small', type: 'button', text: view === 'active' ? 'Back to my order' : 'Back to newest first',
          onclick: function () { sort = defaultSort(); draw(); }
        })
      );
    }
    empty.textContent = view === 'done' ? 'No completed orders yet.' : 'No active orders.';
    empty.hidden = rows.length > 0;
    table.hidden = rows.length === 0;
    totals(rows);
  }

  function load() {
    return db.from('print_requests').select('*').order('sort_order', { ascending: true }).then(function (r) {
      if (r.error) return say(status, r.error.message, true);
      all = r.data;
      draw();
    });
  }

  // Complete an order (moves it to the Completed list) or reopen it (moves it back).
  function moveTo(q, when) {
    save(q, 'completed_at', when).then(function (ok) {
      if (!ok) return;
      say(status, when ? q.name + '’s order moved to Completed.' : q.name + '’s order is active again.');
      draw();
    });
  }

  function remove(q) {
    if (!window.confirm('Delete the order from ' + q.name + '? This can’t be undone.')) return;
    db.from('print_requests').delete().eq('id', q.id).then(function (r) {
      if (r.error) return say(status, r.error.message, true);
      say(status, 'Deleted.');
      load();
    });
  }

  // ---- dragging --------------------------------------------------------

  function onDrop(evt) {
    if (evt.oldIndex === evt.newIndex) return;
    var ids = Array.prototype.map.call(table.querySelectorAll('tbody'), function (b) { return b.getAttribute('data-id'); });
    var id = evt.item.getAttribute('data-id');
    var at = ids.indexOf(id);
    var prev = at > 0 ? Number(byId(ids[at - 1]).sort_order) : null;
    var next = at < ids.length - 1 ? Number(byId(ids[at + 1]).sort_order) : null;

    function failed(r) {
      if (r.error) say(status, r.error.message, true);
      return !r.error;
    }

    if (Order.tooClose(prev, next)) {
      // Two positions have run out of room between them: number the whole list again.
      var full = Order.sortRows(all, 'sort_order', 1).map(function (q) { return q.id; })
        .filter(function (x) { return x !== id; });
      full.splice(at > 0 ? full.indexOf(ids[at - 1]) + 1 : 0, 0, id);
      return Promise.all(Order.renumber(full).map(function (u) {
        return db.from('print_requests').update({ sort_order: u.sort_order }).eq('id', u.id);
      })).then(function (results) {
        if (results.every(failed)) say(status, 'Moved.');
        load();
      });
    }

    var position = Order.between(prev, next);
    db.from('print_requests').update({ sort_order: position }).eq('id', id).then(function (r) {
      if (!failed(r)) return load();
      byId(id).sort_order = position;
      say(status, 'Moved.');
    });
  }

  // ---- adding an order -------------------------------------------------

  function fillSelect(id, list) {
    document.getElementById(id).replaceChildren.apply(document.getElementById(id), options(list));
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var button = form.querySelector('button[type=submit]');
    var fields = {};
    new FormData(form).forEach(function (v, k) { fields[k] = v.trim() === '' ? null : v.trim(); });
    fields.quantity = parseInt(fields.quantity, 10) || 1;
    fields.quoted_price = fields.quoted_price === null ? null : PARSE.money(fields.quoted_price);
    fields.paid_amount = fields.paid_amount === null ? 0 : PARSE.money(fields.paid_amount);
    if (fields.quoted_price === undefined || fields.paid_amount === undefined) {
      return say(status, 'Prices can’t be negative.', true);
    }
    button.disabled = true; // a double tap must not add the order twice
    db.from('print_requests').insert(fields).then(function (r) {
      button.disabled = false;
      if (r.error) return say(status, r.error.message, true);
      form.reset();
      say(status, 'Order added at the top.');
      load();
    });
  });

  viewActive.addEventListener('click', function () { setView('active'); });
  viewDone.addEventListener('click', function () { setView('done'); });
  filter.addEventListener('change', draw);
  search.addEventListener('input', draw);

  fillSelect('category', TYPES);
  fillSelect('finish', FINISHES);

  Shop.requireMember('orders.html').then(function () {
    if (window.Sortable) {
      sortable = window.Sortable.create(table, {
        draggable: 'tbody', handle: '.grip', animation: 150, ghostClass: 'dragging', onEnd: onDrop
      });
    } else {
      say(status, 'Dragging isn’t available (the drag library didn’t load). Everything else works.', true);
    }
    load();
  });
})();
