(function () {
  var db = Shop.db, el = Shop.el, say = Shop.say;
  var list = document.getElementById('list');
  var status = document.getElementById('status');
  var filter = document.getElementById('filter');
  var form = document.getElementById('requestForm');
  var STATUSES = ['new', 'quoted', 'printing', 'ready', 'paid'];
  var all = [];

  function setStatus(request, value) {
    db.from('print_requests').update({ status: value }).eq('id', request.id).then(function (r) {
      if (r.error) say(status, r.error.message, true);
      else say(status, request.name + ' is now “' + value + '”.');
      load();
    });
  }

  function remove(request) {
    if (!window.confirm('Delete the request from ' + request.name + '? This can’t be undone.')) return;
    db.from('print_requests').delete().eq('id', request.id).then(function (r) {
      if (r.error) return say(status, r.error.message, true);
      say(status, 'Deleted.');
      load();
    });
  }

  function card(q) {
    var select = el('select', {
      'aria-label': 'Status for ' + q.name,
      onchange: function () { setStatus(q, select.value); }
    }, STATUSES.map(function (s) { return el('option', { value: s, text: s }); }));
    select.value = q.status;

    var meta = ['sent ' + new Date(q.created_at).toLocaleDateString()];
    if (q.category) meta.push(q.category);
    if (q.finish) meta.push(q.finish);
    if (q.needed_by) meta.push('NEEDED BY ' + q.needed_by);

    return el('article', { class: 'entry' }, [
      el('div', { class: 'entry-top' }, [
        el('h3', { text: (q.item || 'Custom print') + (q.quantity > 1 ? ' × ' + q.quantity : '') }),
        el('span', {}, [
          el('b', { text: q.name + ' ' }),
          q.email ? el('a', { href: 'mailto:' + encodeURIComponent(q.email), text: q.email }) : null
        ])
      ]),
      el('p', { class: 'entry-meta', text: meta.join(' · ') }),
      q.details ? el('p', { class: 'entry-body', text: q.details }) : null,
      el('div', { class: 'entry-actions' }, [
        select,
        q.status === 'paid' ? null : el('a', {
          class: 'btn', href: 'sales.html?request=' + encodeURIComponent(q.id), text: 'Mark sold'
        }),
        el('button', { class: 'btn line', type: 'button', text: 'Delete', onclick: function () { remove(q); } })
      ])
    ]);
  }

  function draw() {
    var want = filter.value;
    var shown = all.filter(function (q) {
      if (want === 'all') return true;
      if (want === 'open') return q.status !== 'paid';
      return q.status === want;
    });
    list.replaceChildren.apply(list, shown.length
      ? shown.map(card)
      : [el('p', { class: 'muted', text: 'Nothing here.' })]);
  }

  function load() {
    return db.from('print_requests').select('*').order('created_at', { ascending: false }).then(function (r) {
      if (r.error) return say(status, r.error.message, true);
      all = r.data;
      draw();
    });
  }

  filter.addEventListener('change', draw);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var button = form.querySelector('button');
    var row = {};
    new FormData(form).forEach(function (v, k) { row[k] = v.trim() === '' ? null : v.trim(); });
    button.disabled = true;
    db.from('print_requests').insert(row).then(function (r) {
      button.disabled = false;
      if (r.error) return say(status, r.error.message, true);
      form.reset();
      say(status, 'Request added.');
      load();
    });
  });

  Shop.requireMember('requests.html').then(load);
})();
