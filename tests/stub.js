/* Local preview only: a stand-in for the supabase library so the shop pages can
   be checked without signing in. Never deployed (see .vercelignore).
   ?who=none -> signed out, ?who=stranger -> signed in but not a member. */
(function () {
  var who = new URLSearchParams(location.search).get('who') || 'member';
  var data = {
    shop_members: who === 'member' ? [{ user_id: 'u1' }] : [],
    sales: [{ id: 's1', created_at: '2026-12-07T12:00:00Z', sold_on: '2026-12-07', item: 'South Park characters',
      quantity: 4, buyer_name: null, buyer_phone: null, print_hours: 16.4, paint_hours: 1, grams: 785,
      roll_price: 13, roll_grams: 1000, price: 30, discount_pct: null, for_friend: false, request_id: null }],
    print_requests: [{ id: 'r1', created_at: '2026-12-06T12:00:00Z', name: 'Sample Person', email: 'sample@example.test',
      category: 'masks', quantity: 2, item: 'Oni mask', details: '<img src=x onerror="window.PWNED=1">\nRed, please.',
      finish: 'Hand-painted', needed_by: '2026-12-20', status: 'new' }]
  };
  window.LOG = [];

  function query(table) {
    var op = 'select', payload, id, single = false;
    var q = {
      select: function () { return q; },
      order: function () { return q; },
      eq: function (col, v) { id = v; return q; },
      maybeSingle: function () { single = true; return q; },
      insert: function (row) { op = 'insert'; payload = row; return q; },
      update: function (row) { op = 'update'; payload = row; return q; },
      delete: function () { op = 'delete'; return q; },
      then: function (ok, bad) {
        var rows = data[table];
        if (op !== 'select') window.LOG.push({ table: table, op: op, row: payload, id: id });
        if (op === 'insert') rows.unshift(Object.assign({ id: 'new' + rows.length, created_at: new Date().toISOString(), status: 'new', request_id: null }, payload));
        if (op === 'update') rows.forEach(function (r) { if (r.id === id) Object.assign(r, payload); });
        if (op === 'delete') data[table] = rows.filter(function (r) { return r.id !== id; });
        var found = id && op === 'select' ? data[table].filter(function (r) { return r.id === id; }) : data[table];
        return Promise.resolve({ data: single ? found[0] || null : found.slice(), error: null }).then(ok, bad);
      }
    };
    return q;
  }

  var session = who === 'none' ? null : { user: { email: 'member@example.test' } };
  window.supabase = {
    createClient: function () {
      return {
        from: query,
        auth: {
          getSession: function () { return Promise.resolve({ data: { session: session } }); },
          signInWithPassword: function () { return Promise.resolve({ error: { message: 'stub' } }); },
          updateUser: function () { return Promise.resolve({}); },
          signOut: function () { return Promise.resolve({}); }
        }
      };
    }
  };
})();
