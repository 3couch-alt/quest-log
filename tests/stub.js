/* Local preview only: a stand-in for the supabase library so the shop pages can
   be checked without signing in. Never deployed (see .vercelignore).
   ?who=none -> signed out, ?who=stranger -> signed in but not a member. */
(function () {
  var who = new URLSearchParams(location.search).get('who') || 'member';
  var data = {
    shop_members: who === 'member' ? [{ user_id: 'u1' }] : [],
    sales: [{ id: 's1', created_at: '2026-12-07T12:00:00Z', sold_on: '2026-12-07', item: 'South Park characters',
      quantity: 4, buyer_name: null, buyer_phone: null, print_hours: 16.4, paint_hours: 1, grams: 785,
      roll_price: 13, roll_grams: 1000, price: 30, discount_pct: null, for_friend: false, request_id: null  },
      { id: 's2', created_at: '2026-12-11T12:00:00Z', sold_on: '2026-12-11', item: 'Ornaments', quantity: 12, buyer_name: 'Done Deal',
        buyer_phone: null, print_hours: 5, paint_hours: null, grams: 100, roll_price: 13, roll_grams: 1000, price: 50,
        discount_pct: null, for_friend: false, request_id: 'r4' }],
    shop_people: [{ person: 'jeremy', email: 'j@example.test' }, { person: 'chucky', email: null }, { person: 'yusiff', email: null }],
    print_requests: [
      { id: 'r1', created_at: '2026-12-06T12:00:00Z', name: 'Sample Person', email: 'sample@example.test', phone: '555-0100',
        category: 'masks', quantity: 2, item: 'Oni mask', details: '<img src=x onerror="window.PWNED=1">\nRed, please.',
        finish: 'Hand-painted', needed_by: '2026-12-20', status: 'quoted', priority: 'high', quoted_price: 60, paid_amount: 20, sort_order: 1, completed_at: null, order_no: 1, assignee: 'jeremy', reminders: ['chucky'], photos: ['11111111-1111-4111-8111-111111111111/a.jpg', '11111111-1111-4111-8111-111111111111/b.jpg'], quote_valid_until: '2026-12-05', payment_method: 'Venmo', paid_on: '2026-12-08', model_link: 'https://example.test/m' },
      { id: 'r2', created_at: '2026-12-09T12:00:00Z', name: 'Blanks Only', email: null, phone: null,
        category: null, quantity: 1, item: null, details: null,
        finish: null, needed_by: null, status: 'new', priority: 'medium', quoted_price: null, paid_amount: 0, sort_order: 2, completed_at: null, order_no: 2, assignee: null, quote_valid_until: null, payment_method: null, paid_on: null, model_link: null },
      { id: 'r3', created_at: '2026-12-10T12:00:00Z', name: '<b>Bold Name</b>', email: 'b@example.test', phone: '555-0111',
        category: 'figures', quantity: 4, item: 'South Park characters', details: 'Paid more than quoted.',
        finish: null, needed_by: '2026-12-15', status: 'printing', priority: 'low', quoted_price: 10, paid_amount: 25, sort_order: 3, completed_at: null, order_no: 3, assignee: 'chucky', quote_valid_until: null, payment_method: null, paid_on: null, model_link: null },
      { id: 'r4', created_at: '2026-12-11T12:00:00Z', name: 'Done Deal', email: null, phone: '555-0122',
        category: 'decor', quantity: 12, item: 'Ornaments', details: null,
        finish: 'Bare filament (any color)', needed_by: '2026-12-01', status: 'done', priority: 'medium', quoted_price: 50, paid_amount: 50, sort_order: 4, completed_at: '2026-12-11T18:00:00Z', order_no: 4, assignee: 'yusiff', quote_valid_until: null, payment_method: null, paid_on: null, model_link: null }
    ]
  };
  window.LOG = [];

  function query(table) {
    var op = 'select', payload, id, single = false, nullCol = null, touched = null;
    var q = {
      select: function () { return q; },
      order: function () { return q; },
      eq: function (col, v) { id = v; return q; },
      is: function (col) { nullCol = col; return q; },
      maybeSingle: function () { single = true; return q; },
      insert: function (row) { op = 'insert'; payload = row; return q; },
      update: function (row) { op = 'update'; payload = row; return q; },
      delete: function () { op = 'delete'; return q; },
      then: function (ok, bad) {
        var rows = data[table];
        if (op !== 'select') window.LOG.push({ table: table, op: op, row: payload, id: id });
        if (op === 'insert') rows.unshift(Object.assign({ id: 'new' + rows.length, created_at: new Date().toISOString(), status: 'new', priority: 'medium', paid_amount: 0, completed_at: null, sort_order: -Date.now() / 1000, request_id: null }, payload));
        if (op === 'update') {
          touched = rows.filter(function (r) { return r.id === id && (!nullCol || r[nullCol] === null || r[nullCol] === undefined); });
          touched.forEach(function (r) { Object.assign(r, payload); });
        }
        if (op === 'delete') data[table] = rows.filter(function (r) { return r.id !== id; });
        var found = touched ? touched : id && op === 'select' ? data[table].filter(function (r) { return r.id === id; }) : data[table];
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
        storage: { from: function () { return {
          createSignedUrls: function (paths) {
            window.LOG.push({ signed: paths });
            return Promise.resolve({ data: paths.map(function (p, i) { return { path: p, signedUrl: '/images/' + ['concept-dog.jpg', 'concept-bones.jpg'][i % 2] }; }), error: null });
          },
          remove: function (paths) { window.LOG.push({ removed: paths }); return Promise.resolve({ data: [], error: null }); }
        }; } },
        functions: { invoke: function (name, opts) {
          window.LOG.push({ fn: name, body: opts.body });
          return Promise.resolve(window.INVOKE_ERROR ? { data: null, error: { context: { json: function () { return Promise.resolve({ error: window.INVOKE_ERROR }); } } } } : { data: { ok: true }, error: null });
        } },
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
