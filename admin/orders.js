(function () {
  var db = Shop.db, el = Shop.el, say = Shop.say;
  var table = document.getElementById('orders');
  var status = document.getElementById('status');
  var filter = document.getElementById('filter');
  var search = document.getElementById('search');
  var note = document.getElementById('sortNote');
  var empty = document.getElementById('empty');
  var form = document.getElementById('orderForm');
  var people = document.getElementById('people');
  var meSelect = document.getElementById('me');

  var STATUSES = [['new', 'New'], ['quoted', 'Quoted'], ['approved', 'Approved'], ['printing', 'Printing'],
    ['ready', 'Ready'], ['waiting', 'Waiting on customer'], ['hold', 'On hold'], ['canceled', 'Canceled']];
  var PEOPLE = [['jeremy', 'Jeremy'], ['chucky', 'Chuccy'], ['yusiff', 'Yusiff']];
  var PAY_LABEL = { none: 'No quote', unpaid: 'Unpaid', partial: 'Part paid', paid: 'Paid', over: 'Overpaid' };
  var METHODS = ['', 'Cash', 'Venmo', 'Zelle', 'Card', 'Check', 'Other'];
  var PRIORITIES = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']];
  var TYPES = [['', '—'], ['masks', 'Masks'], ['figures', 'Figures'], ['painted', 'Painted'], ['custom', 'Custom'],
    ['wall', 'Wall art'], ['home', 'Home'], ['decor', 'Decor'], ['props', 'Props'], ['other', 'Other']];
  var FINISHES = ['', 'Bare filament (any color)', 'Hand-painted', 'Not sure yet'];
  // The table's columns, left to right. sort = the field to sort by (none if it can't be
  // sorted); w = starting width in pixels, which anyone can drag wider or narrower.
  var HEAD = [
    { id: 'name', sort: 'name', label: 'Customer', cls: 'sticky', w: 120 },
    { id: 'item', sort: 'item', label: 'Item', w: 170 },
    { id: 'finish', sort: 'finish', label: 'Paint?', w: 150 },
    { id: 'quantity', sort: 'quantity', label: 'Qty', w: 60 },
    { id: 'needed_by', sort: 'needed_by', label: 'Due', w: 140 },
    { id: 'assignee', sort: 'assignee', label: 'Who', w: 100 },
    { id: 'photos', label: 'Photos', w: 90 },
    { id: 'status', sort: 'status', label: 'Status', w: 120 },
    { id: 'priority', sort: 'priority', label: 'Priority', w: 100 },
    { id: 'order_no', sort: 'order_no', label: 'No.', w: 90 },
    { id: 'quoted_price', sort: 'quoted_price', label: 'Quoted', w: 90 },
    { id: 'quote_valid_until', sort: 'quote_valid_until', label: 'Quote good until', w: 140 },
    { id: 'paid_amount', sort: 'paid_amount', label: 'Paid', w: 90 },
    { id: 'owed', label: 'Owed', w: 90 },
    { id: 'payment', label: 'Payment', w: 100 },
    { id: 'payment_method', sort: 'payment_method', label: 'Paid by', w: 100 },
    { id: 'paid_on', sort: 'paid_on', label: 'Paid on', w: 140 },
    { id: 'created_at', sort: 'created_at', label: 'Ordered', w: 140 },
    { id: 'phone', sort: 'phone', label: 'Phone', w: 130 },
    { id: 'email', sort: 'email', label: 'Email', w: 190 },
    { id: 'model_link', sort: 'model_link', label: 'Model link', w: 170 },
    { id: 'category', sort: 'category', label: 'Type', w: 110 },
    { id: 'notes', label: 'Notes', cls: 'notes-col', w: 90 },
    { id: 'actions', label: '', cls: 'actions-col', w: 330 }
  ];
  var GRIP_W = 36;
  var widths = {};
  try { widths = JSON.parse(window.localStorage.getItem('jcyWidths') || '{}') || {}; } catch (e) { widths = {}; }
  function width(c) { return Math.max(40, Number(widths[c.id]) || c.w); }

  var all = [];
  var person = 'all'; // all, unassigned, or one of PEOPLE
  var me = '';        // which of the three is using this device
  var saved = null;
  try { saved = window.localStorage.getItem('jcyPerson'); } catch (e) { /* private mode: no memory, fine */ }
  try { me = window.localStorage.getItem('jcyMe') || ''; } catch (e) { /* ignore */ }
  if (!PEOPLE.some(function (p) { return p[0] === me; })) me = '';
  if (saved && (saved === 'unassigned' || PEOPLE.some(function (p) { return p[0] === saved; }))) person = saved;
  var sort = defaultSort();
  var sortable = null;

  // Orders sit in the order you dragged them. A finished order is completed from
  // the Sales page, which then hides it here (completed_at is set).
  function defaultSort() { return { key: 'sort_order', dir: 1 }; }
  function isDefault() { return sort.key === 'sort_order' && sort.dir === 1; }

  function byId(id) {
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function today() { return localDate(new Date().toISOString()); }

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
      var go = function () {
        save(q, key, value, back).then(function (ok) {
          if (ok && key === 'priority') node.closest('tbody').setAttribute('data-priority', value);
          if (ok && (key === 'status' || key === 'assignee')) draw();
        });
      };
      // A job that is stuck needs a reason written down, or it gets forgotten.
      if (key === 'status' && (value === 'waiting' || value === 'hold') && !(q.details || '').trim()) {
        var why = window.prompt(value === 'waiting'
          ? 'What are you waiting on, and who is chasing it?'
          : 'Why is this on hold?');
        if (why === null || why.trim() === '') {
          say(status, 'Add a reason first, so it doesn’t get forgotten.', true);
          return back();
        }
        return save(q, 'details', why.trim().slice(0, 3000), back).then(function (ok) { if (ok) go(); else back(); });
      }
      go();
    });
    return el('td', { class: 'c-' + key }, [node]);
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
    var pay = Order.payment(q.quoted_price, q.paid_amount);
    var badge = body.querySelector('.pay');
    badge.textContent = PAY_LABEL[pay];
    badge.className = 'pay pay-' + pay;
    body.setAttribute('data-payment', pay);
    body.setAttribute('data-paint', paintKind(q));
    body.setAttribute('data-due', closed(q) ? 'none' : Order.dueState(q.needed_by, today()));
    body.setAttribute('data-quote', quoteExpired(q) ? 'expired' : 'ok');
  }

  // painted, bare, unsure, or '' when nobody said
  function paintKind(q) {
    if (q.finish === 'Hand-painted') return 'painted';
    if (q.finish === 'Not sure yet') return 'unsure';
    return q.finish ? 'bare' : '';
  }

  function closed(q) { return q.status === 'canceled' || q.status === 'done'; }

  // A quote the customer never answered, past its date.
  function quoteExpired(q) {
    return !!q.quote_valid_until && (q.status === 'quoted' || q.status === 'new') && q.quote_valid_until < today();
  }

  // ---- one order = one <tbody> (the row, plus a hidden notes row) -------

  // "Remind me": the daily job emails whoever ticked it when the order is
  // 5, 10, 15... days from its due date.
  function remindBox(q) {
    var box = el('input', { type: 'checkbox' });
    var list = q.reminders || [];
    box.checked = !!me && list.indexOf(me) !== -1;
    var others = list.filter(function (p) { return p !== me; }).map(function (p) {
      return PEOPLE.filter(function (x) { return x[0] === p; })[0][1];
    });
    var label = el('label', {
      class: 'remind-me',
      title: 'Email me every 5 days before it’s due' + (others.length ? ' (also on for ' + others.join(', ') + ')' : '')
    }, [box, document.createTextNode(' Remind me')]);
    box.addEventListener('change', function () {
      if (!me) {
        box.checked = false;
        say(status, 'Pick who you are first (the “I’m” box above).', true);
        return meSelect.focus();
      }
      var now = (q.reminders || []).filter(function (p) { return p !== me; });
      if (box.checked) now.push(me);
      save(q, 'reminders', now, function () { box.checked = !box.checked; }).then(function (ok) {
        if (ok && box.checked && !q.needed_by) say(status, 'Reminder on, but this order has no due date yet, so nothing will be sent until you add one.');
        else if (ok) say(status, box.checked ? 'You’ll get an email every 5 days before it’s due.' : 'Reminder off.');
      });
    });
    return label;
  }

  function row(q) {
    var priority = el('select', { class: 'priority' }, options(PRIORITIES));
    var type = el('select', {}, options(TYPES, q.category));
    var finish = el('select', {}, options(FINISHES, q.finish));
    var statusSelect = el('select', {}, options(STATUSES, q.status));
    var method = el('select', {}, options(METHODS, q.payment_method));
    var who = el('select', {}, options([['', '—']].concat(PEOPLE), q.assignee));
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
    customer.className = 'c-name sticky';
    var owed = el('td', { class: 'owed c-owed' });
    var pay = el('td', { class: 'c-payment' }, [el('span', { class: 'pay' })]);
    var orderNo = el('td', { class: 'order-no c-order_no', text: Order.orderLabel(q.order_no) });

    var actions = el('td', { class: 'row-actions actions-col' }, [
      q.assignee ? null : el('button', {
        class: 'btn small claim', type: 'button', text: 'Claim', title: 'Put this on your list',
        onclick: function () { claim(q); }
      }),
      el('a', {
        class: 'btn small line', href: 'sales.html?request=' + encodeURIComponent(q.id), text: 'Complete',
        title: 'Opens the sale form with this order filled in'
      }),
      remindBox(q),
      el('button', {
        class: 'btn line small', type: 'button', text: 'Delete',
        onclick: function () { remove(q); }
      })
    ]);

    var cells = {
      name: customer,
      item: editable(q, 'item', 'Item', input('text', { maxlength: '120' }), PARSE.text),
      finish: editable(q, 'finish', 'Paint or bare', finish, null),
      quantity: editable(q, 'quantity', 'Quantity', input('number', { min: '1', max: '100', step: '1', inputmode: 'numeric' }), PARSE.quantity),
      needed_by: editable(q, 'needed_by', 'Due date', input('date'), PARSE.date),
      assignee: editable(q, 'assignee', 'Who', who, null),
      photos: el('td', { class: 'c-photos' }, [(q.photos || []).length
        ? el('button', {
          class: 'btn small line photo-btn', type: 'button', text: '📷 ' + q.photos.length,
          title: 'See the customer’s photos', onclick: function () { showPhotos(q); }
        })
        : el('span', { class: 'muted', text: '—' })]),
      status: editable(q, 'status', 'Status', statusSelect, null),
      priority: editable(q, 'priority', 'Priority', priority, null),
      order_no: orderNo,
      quoted_price: editable(q, 'quoted_price', 'Quoted price', input('number', { min: '0', step: '0.01', inputmode: 'decimal' }), PARSE.money),
      quote_valid_until: editable(q, 'quote_valid_until', 'Quote good until', input('date'), PARSE.date),
      paid_amount: editable(q, 'paid_amount', 'Paid so far', input('number', { min: '0', step: '0.01', inputmode: 'decimal' }), PARSE.paid),
      owed: owed,
      payment: pay,
      payment_method: editable(q, 'payment_method', 'Paid by', method, null),
      paid_on: editable(q, 'paid_on', 'Paid on', input('date'), PARSE.date),
      created_at: editable(q, 'created_at', 'Date ordered', input('date'), PARSE.ordered),
      phone: editable(q, 'phone', 'Phone', input('tel', { maxlength: '30' }), PARSE.text),
      email: editable(q, 'email', 'Email', input('email', { maxlength: '120' }), PARSE.text),
      model_link: editable(q, 'model_link', 'Model link', input('url', { maxlength: '300', placeholder: 'https://…' }), PARSE.text),
      category: editable(q, 'category', 'Type', type, null),
      notes: el('td', { class: 'notes-col' }, [toggle]),
      actions: actions
    };
    var main = el('tr', {}, [grip].concat(HEAD.map(function (c) { return cells[c.id]; })));

    var body = el('tbody', { 'data-id': q.id, 'data-priority': q.priority, 'data-status': q.status }, [main, notesRow]);
    return body;
  }

  // ---- what shows ------------------------------------------------------

  function visible() {
    var want = filter.value;
    var text = search.value.trim().toLowerCase();
    var rows = all.filter(function (q) {
      if (q.completed_at) return false;
      if (person === 'unassigned' ? q.assignee : (person !== 'all' && q.assignee !== person)) return false;
      if (want === 'all') return q.status !== 'canceled';
      if (want === 'paint') return paintKind(q) === 'painted';
      if (want === 'owed') return !closed(q) && ['unpaid', 'partial'].indexOf(Order.payment(q.quoted_price, q.paid_amount)) !== -1;
      if (want === 'soon') return !closed(q) && ['late', 'soon'].indexOf(Order.dueState(q.needed_by, today())) !== -1;
      return q.status === want;
    });
    if (text) {
      rows = rows.filter(function (q) {
        return [q.name, q.item, q.phone, q.email, q.details, Order.orderLabel(q.order_no)].join(' ').toLowerCase().indexOf(text) !== -1;
      });
    }
    return Order.sortRows(rows, sort.key, sort.dir);
  }

  function totals(rows) {
    var quoted = 0, paid = 0, owed = 0;
    rows.forEach(function (q) {
      if (q.status === 'canceled') return;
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

  function tableWidth() {
    return HEAD.reduce(function (sum, c) { return sum + width(c); }, GRIP_W);
  }

  // Drag the right edge of a header to make that column wider or narrower.
  function resizer(c, col) {
    var grab = el('span', { class: 'col-resize', title: 'Drag to resize', 'aria-hidden': 'true' });
    grab.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var startX = e.clientX, start = width(c);
      grab.setPointerCapture(e.pointerId);
      grab.classList.add('active');
      function move(ev) {
        widths[c.id] = Math.max(40, Math.round(start + ev.clientX - startX));
        col.style.width = widths[c.id] + 'px';
        table.style.width = tableWidth() + 'px';
      }
      function up() {
        grab.removeEventListener('pointermove', move);
        grab.removeEventListener('pointerup', up);
        grab.removeEventListener('pointercancel', up);
        grab.classList.remove('active');
        try { window.localStorage.setItem('jcyWidths', JSON.stringify(widths)); } catch (err) { /* ignore */ }
      }
      grab.addEventListener('pointermove', move);
      grab.addEventListener('pointerup', up);
      grab.addEventListener('pointercancel', up);
    });
    grab.addEventListener('click', function (e) { e.stopPropagation(); });
    return grab;
  }

  function drawHead() {
    var cols = [el('col', { style: 'width:' + GRIP_W + 'px' })];
    var byId = {};
    HEAD.forEach(function (c) {
      byId[c.id] = el('col', { style: 'width:' + width(c) + 'px' });
      cols.push(byId[c.id]);
    });
    var group = table.querySelector('colgroup') || table.insertBefore(el('colgroup'), table.firstChild);
    group.replaceChildren.apply(group, cols);
    table.style.width = tableWidth() + 'px';

    var head = table.querySelector('thead');
    var tr = el('tr', {}, [el('th', { class: 'grip-head' }, [
      el('button', {
        class: 'sort', type: 'button', title: 'Back to my order', 'aria-label': 'Back to my order', text: '#',
        onclick: function () { sort = defaultSort(); draw(); }
      })
    ])].concat(HEAD.map(function (c) {
      var th = el('th', { scope: 'col', class: c.cls || '' });
      if (!c.sort) {
        th.appendChild(document.createTextNode(c.label));
      } else {
        var active = sort.key === c.sort;
        th.setAttribute('aria-sort', active ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none');
        th.appendChild(el('button', {
          class: 'sort', type: 'button',
          text: c.label + (active ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''),
          onclick: function () {
            sort = sort.key === c.sort ? { key: c.sort, dir: -sort.dir } : { key: c.sort, dir: 1 };
            draw();
          }
        }));
      }
      th.appendChild(resizer(c, byId[c.id]));
      return th;
    })));
    head.replaceChildren(tr);
  }

  document.getElementById('resetWidths').addEventListener('click', function () {
    widths = {};
    try { window.localStorage.removeItem('jcyWidths'); } catch (e) { /* ignore */ }
    drawHead();
    say(status, 'Column sizes back to normal.');
  });

  function drawPeople() {
    var open = all.filter(function (q) { return !q.completed_at && q.status !== 'canceled'; });
    var tabs = [['all', 'Everyone']].concat(PEOPLE, [['unassigned', 'Nobody yet']]);
    people.replaceChildren.apply(people, tabs.map(function (t) {
      var n = open.filter(function (q) {
        return t[0] === 'all' || (t[0] === 'unassigned' ? !q.assignee : q.assignee === t[0]);
      }).length;
      var b = el('button', {
        type: 'button', 'aria-pressed': String(person === t[0]),
        class: t[0] === 'unassigned' && n > 0 ? 'attention' : ''
      }, [
        document.createTextNode(t[1]), el('span', { text: String(n) })
      ]);
      b.addEventListener('click', function () {
        person = t[0];
        try { window.localStorage.setItem('jcyPerson', person); } catch (e) { /* ignore */ }
        draw();
      });
      return b;
    }));
  }

  function draw() {
    var rows = visible();
    drawPeople();
    var mine = isDefault();
    drawHead();
    Array.prototype.forEach.call(table.querySelectorAll('tbody'), function (b) { b.remove(); });
    rows.forEach(function (q) { table.appendChild(row(q)); });
    rows.forEach(refreshRow);
    table.classList.toggle('locked', !mine);
    if (sortable) sortable.option('disabled', !mine);
    note.hidden = isDefault();
    if (!isDefault()) {
      var label = HEAD.filter(function (h) { return h.sort === sort.key; })[0];
      note.replaceChildren(
        document.createTextNode('Sorted by ' + (label ? label.label.toLowerCase() : sort.key) + ', so dragging is off. '),
        el('button', {
          class: 'btn line small', type: 'button', text: 'Back to my order',
          onclick: function () { sort = defaultSort(); draw(); }
        })
      );
    }
    empty.textContent = person === 'all' ? 'No orders waiting.' : 'No orders waiting on this tab.';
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

  // Take an unclaimed order. The update only goes through if nobody has claimed it yet,
  // so two people pressing Claim at once can't both get it.
  function claim(q) {
    if (!me) {
      say(status, 'Pick who you are first (the “I’m” box above), then press Claim.', true);
      return meSelect.focus();
    }
    db.from('print_requests').update({ assignee: me }).eq('id', q.id).is('assignee', null).select('id').then(function (r) {
      if (r.error) return say(status, r.error.message, true);
      if (!r.data || r.data.length === 0) {
        say(status, 'Someone else just claimed that one.', true);
        return load();
      }
      q.assignee = me;
      say(status, 'Claimed. It’s on ' + PEOPLE.filter(function (p) { return p[0] === me; })[0][1] + '’s list now.');
      draw();
    });
  }

  // ---- customer photos ---------------------------------------------------

  var viewer = document.getElementById('photoViewer');
  var viewerGrid = document.getElementById('photoGrid');
  var viewerTitle = document.getElementById('photoTitle');
  document.getElementById('photoClose').addEventListener('click', function () { viewer.close(); });
  viewer.addEventListener('click', function (e) { if (e.target === viewer) viewer.close(); });

  // Photos are private, so each one gets a link that works for an hour.
  function showPhotos(q) {
    viewerTitle.textContent = 'Photos from ' + (q.name || 'customer') + (q.item ? ' · ' + q.item : '');
    viewerGrid.replaceChildren(el('p', { class: 'muted', text: 'Loading…' }));
    viewer.showModal();
    db.storage.from('request-photos').createSignedUrls(q.photos, 3600).then(function (r) {
      if (r.error) return viewerGrid.replaceChildren(el('p', { class: 'err', text: r.error.message }));
      viewerGrid.replaceChildren.apply(viewerGrid, r.data.map(function (p, i) {
        if (!p.signedUrl) return el('p', { class: 'muted', text: 'Photo ' + (i + 1) + ' is missing.' });
        return el('a', { href: p.signedUrl, target: '_blank', rel: 'noopener', title: 'Open full size' }, [
          el('img', { src: p.signedUrl, alt: 'Customer photo ' + (i + 1), loading: 'lazy' })
        ]);
      }));
    });
  }

  function remove(q) {
    if (!window.confirm('Delete the order from ' + q.name + '? This can’t be undone.')) return;
    db.from('print_requests').delete().eq('id', q.id).then(function (r) {
      if (r.error) return say(status, r.error.message, true);
      if ((q.photos || []).length) db.storage.from('request-photos').remove(q.photos);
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
    if (!fields.assignee && PEOPLE.some(function (p) { return p[0] === person; })) fields.assignee = person;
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

  // Two spreadsheet files: every order (finished ones too) and every sale.
  function download(name, rows) {
    var blob = new Blob(['\ufeff' + Order.toCsv(rows)], { type: 'text/csv;charset=utf-8' });
    var a = el('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  document.getElementById('backupBtn').addEventListener('click', function () {
    var stamp = today();
    Promise.all([db.from('print_requests').select('*').order('order_no'), db.from('sales').select('*').order('sold_on')])
      .then(function (r) {
        var failed = r[0].error || r[1].error;
        if (failed) return say(status, failed.message, true);
        if (r[0].data.length) download('jcy-orders-' + stamp + '.csv', r[0].data);
        if (r[1].data.length) setTimeout(function () { download('jcy-sales-' + stamp + '.csv', r[1].data); }, 400);
        say(status, 'Backup downloaded. Keep a copy somewhere other than this computer.');
      });
  });

  // Where each person's reminders go. Only shop members can read or change these.
  var contactForm = document.getElementById('contactForm');

  function loadContacts() {
    return db.from('shop_people').select('*').then(function (r) {
      if (r.error) return;
      r.data.forEach(function (c) {
        var box = contactForm.elements[c.person];
        if (box) box.value = c.email || '';
      });
    });
  }

  contactForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var button = contactForm.querySelector('button[type=submit]');
    button.disabled = true;
    Promise.all(PEOPLE.map(function (p) {
      var v = contactForm.elements[p[0]].value.trim();
      return db.from('shop_people').update({ email: v === '' ? null : v, updated_at: new Date().toISOString() }).eq('person', p[0]);
    })).then(function (results) {
      button.disabled = false;
      var bad = results.filter(function (r) { return r.error; })[0];
      say(status, bad ? 'One of those didn’t look like an email address.' : 'Saved. Reminders will go to these addresses.', !!bad);
    });
  });

  filter.addEventListener('change', draw);
  search.addEventListener('input', draw);

  fillSelect('category', TYPES);
  fillSelect('finish', FINISHES);
  meSelect.replaceChildren.apply(meSelect, options([['', 'Pick…']].concat(PEOPLE), me));
  meSelect.value = me;
  meSelect.addEventListener('change', function () {
    me = meSelect.value;
    try { window.localStorage.setItem('jcyMe', me); } catch (e) { /* ignore */ }
    draw();
  });
  fillSelect('assignee', [['', 'Whoever’s open tab']].concat(PEOPLE));

  Shop.requireMember('orders.html').then(function () {
    if (window.Sortable) {
      sortable = window.Sortable.create(table, {
        draggable: 'tbody', handle: '.grip', animation: 150, ghostClass: 'dragging', onEnd: onDrop
      });
    } else {
      say(status, 'Dragging isn’t available (the drag library didn’t load). Everything else works.', true);
    }
    load();
    loadContacts();
  });
})();
