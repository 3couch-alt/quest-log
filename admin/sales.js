(function () {
  var db = Shop.db, el = Shop.el, say = Shop.say;
  var form = document.getElementById('saleForm');
  var list = document.getElementById('list');
  var status = document.getElementById('status');
  var fields = ['item', 'quantity', 'sold_on', 'buyer_name', 'buyer_phone', 'print_hours',
    'paint_hours', 'price', 'discount_pct', 'grams', 'roll_price', 'roll_grams', 'payment_method'];
  var editing = null;      // id of the sale being edited
  var fromRequest = null;  // id of the request this sale came from
  var lastRollPrice = '';

  // By id: form.elements.item is the collection's own item() method, not our field.
  function input(name) { return document.getElementById(name); }

  function today() {
    var d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function figures(s) {
    return Calc.compute({
      grams: s.grams, rollPrice: s.roll_price, rollGrams: s.roll_grams,
      price: s.price, discountPct: s.discount_pct, printHours: s.print_hours, paintHours: s.paint_hours
    });
  }

  function values() {
    var v = {};
    fields.forEach(function (f) {
      var raw = input(f).value.trim();
      v[f] = raw === '' ? null : raw;
    });
    v.for_friend = input('for_friend').checked;
    return v;
  }

  function preview() {
    var r = figures(values());
    var priced = input('price').value !== '';
    document.getElementById('pPaid').textContent = priced ? Calc.money(r.soldFor) : '—';
    document.getElementById('pCost').textContent = Calc.money(r.filamentCost);
    var profit = document.getElementById('pProfit');
    profit.textContent = priced ? Calc.money(r.profit) : '—';
    profit.className = priced && r.profit < 0 ? 'loss' : '';
    document.getElementById('pHour').textContent = priced ? Calc.money(r.perHour) : '—';
  }

  function clearForm() {
    editing = null;
    fromRequest = null;
    form.reset();
    input('sold_on').value = today();
    input('roll_price').value = lastRollPrice;
    document.getElementById('formTitle').textContent = 'Add a sale';
    document.getElementById('cancelBtn').hidden = true;
    preview();
  }

  function edit(sale) {
    editing = sale.id;
    fromRequest = null;
    fields.forEach(function (f) { input(f).value = sale[f] === null ? '' : sale[f]; });
    input('for_friend').checked = !!sale.for_friend;
    document.getElementById('formTitle').textContent = 'Edit sale';
    document.getElementById('cancelBtn').hidden = false;
    status.textContent = '';
    preview();
    form.scrollIntoView();
  }

  function remove(sale) {
    var back = sale.request_id ? ' The order it came from goes back on the Orders list.' : '';
    if (!window.confirm('Delete the sale “' + sale.item + '”? This can’t be undone.' + back)) return;
    db.from('sales').delete().eq('id', sale.id).then(function (r) {
      if (r.error) return say(status, r.error.message, true);
      if (editing === sale.id) clearForm();
      say(status, 'Deleted.');
      load();
      if (!sale.request_id) return;
      db.from('print_requests').update({ status: 'ready', completed_at: null }).eq('id', sale.request_id).then(function (u) {
        if (u.error) say(status, 'Sale deleted, but its order wasn’t put back on the Orders list.', true);
        else say(status, 'Deleted. The order is back on the Orders list.');
      });
    });
  }

  function card(s) {
    var r = figures(s);
    var buyer = [s.buyer_name, s.buyer_phone].filter(Boolean).join(' · ') || 'buyer not noted';
    var meta = [s.sold_on, 'sold to ' + buyer];
    if (s.for_friend) meta.push('FRIEND');
    var paid = 'sold for ' + Calc.money(r.soldFor);
    if (s.discount_pct) paid += ' (' + s.discount_pct + '% off ' + Calc.money(Number(s.price)) + ')';
    var work = [];
    if (s.print_hours !== null) work.push(Number(s.print_hours) + ' h print');
    if (s.paint_hours !== null) work.push(Number(s.paint_hours) + ' h paint');
    if (s.grams !== null) work.push(Number(s.grams) + ' g');
    return el('article', { class: 'entry' }, [
      el('div', { class: 'entry-top' }, [
        el('h3', { text: s.item + (s.quantity > 1 ? ' × ' + s.quantity : '') }),
        el('b', { class: r.profit < 0 ? 'loss' : '', text: Calc.money(r.profit) + ' profit' })
      ]),
      el('p', { class: 'entry-meta', text: meta.join(' · ') }),
      el('p', { class: 'entry-meta', text: [
        paid,
        'filament ' + Calc.money(r.filamentCost)
      ].concat(work, r.perHour === null ? [] : [Calc.money(r.perHour) + ' per hour']).join(' · ') }),
      el('div', { class: 'entry-actions' }, [
        el('button', { class: 'btn line', type: 'button', text: 'Edit', onclick: function () { edit(s); } }),
        el('button', { class: 'btn line', type: 'button', text: 'Delete', onclick: function () { remove(s); } })
      ])
    ]);
  }

  function totals(sales) {
    var sum = { in: 0, filament: 0, profit: 0, hours: 0 };
    sales.forEach(function (s) {
      var r = figures(s);
      sum.in += r.soldFor;
      sum.filament += r.filamentCost;
      sum.profit += r.profit;
      sum.hours += r.hours;
    });
    document.getElementById('totalIn').textContent = Calc.money(sum.in);
    document.getElementById('totalFilament').textContent = Calc.money(sum.filament);
    document.getElementById('totalProfit').textContent = Calc.money(sum.profit);
    document.getElementById('totalHours').textContent = String(Math.round(sum.hours * 10) / 10);
  }

  function load() {
    return db.from('sales').select('*')
      .order('sold_on', { ascending: false })
      .order('created_at', { ascending: false })
      .then(function (r) {
        if (r.error) return say(status, r.error.message, true);
        totals(r.data);
        var priced = r.data.find(function (s) { return s.roll_price !== null; });
        lastRollPrice = priced ? priced.roll_price : '';
        if (!editing && input('roll_price').value === '') {
          input('roll_price').value = lastRollPrice;
          preview();
        }
        list.replaceChildren.apply(list, r.data.length
          ? r.data.map(card)
          : [el('p', { class: 'muted', text: 'No sales yet.' })]);
      });
  }

  // Arriving from "Mark sold" on the requests page.
  function prefillFromRequest() {
    var id = new URLSearchParams(location.search).get('request');
    if (!id) return;
    db.from('print_requests').select('*').eq('id', id).maybeSingle().then(function (r) {
      if (r.error || !r.data) return say(status, 'Couldn’t find that request.', true);
      fromRequest = r.data.id;
      input('item').value = r.data.item || r.data.category || 'Custom print';
      input('quantity').value = r.data.quantity;
      input('buyer_name').value = r.data.name;
      input('buyer_phone').value = r.data.phone || '';
      if (r.data.quoted_price !== null) input('price').value = r.data.quoted_price;
      input('payment_method').value = r.data.payment_method || '';
      document.getElementById('cancelBtn').hidden = false;
      preview();
      say(status, 'Filled in from ' + r.data.name + '’s order. Check the price and save.');
    });
  }

  form.addEventListener('input', preview);
  document.getElementById('cancelBtn').addEventListener('click', function () {
    history.replaceState(null, '', 'sales.html');
    status.textContent = '';
    clearForm();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var button = document.getElementById('saveBtn');
    var row = values();
    var requestId = fromRequest;
    if (requestId) row.request_id = requestId;
    button.disabled = true; // a double tap must not record the sale twice
    var query = editing
      ? db.from('sales').update(row).eq('id', editing)
      : db.from('sales').insert(row);
    query.then(function (r) {
      button.disabled = false;
      if (r.error) return say(status, r.error.message, true);
      say(status, 'Saved.');
      history.replaceState(null, '', 'sales.html');
      clearForm();
      load();
      if (!requestId) return;
      db.from('print_requests').update({ status: 'done', completed_at: new Date().toISOString() }).eq('id', requestId).then(function (u) {
        if (u.error) say(status, 'Sale saved, but the order wasn’t marked finished.', true);
      });
    });
  });

  Shop.requireMember('sales.html').then(function () {
    clearForm();
    load();
    prefillFromRequest();
  });
})();
