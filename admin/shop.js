/* Shared by the shop-only pages: database client, sign-in check, header.
   Hiding a page is not the protection; the database refuses anyone who is not
   on the shop_members list, whatever this file does. */
(function () {
  var db = window.supabase.createClient(window.SHOP_CONFIG.url, window.SHOP_CONFIG.key);

  // Build elements with text only, so nothing a customer typed runs as HTML.
  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') node.textContent = props[k];
      else if (k === 'class') node.className = props[k];
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), props[k]);
      else node.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function say(node, message, bad) {
    node.textContent = message;
    node.className = 'form-status ' + (bad ? 'err' : 'ok');
  }

  function header(current, email) {
    function link(href, label) {
      var a = el('a', { href: href, text: label });
      if (href === current) a.setAttribute('aria-current', 'page');
      return a;
    }
    var status = el('p', { class: 'form-status', role: 'status' });
    var pass = el('input', { type: 'password', minlength: '8', required: '', autocomplete: 'new-password', id: 'newPassword' });
    var form = el('form', {
      class: 'password-form',
      onsubmit: function (e) {
        e.preventDefault();
        db.auth.updateUser({ password: pass.value }).then(function (r) {
          if (r.error) return say(status, r.error.message, true);
          form.reset();
          say(status, 'Password changed.');
        });
      }
    }, [
      el('label', { for: 'newPassword', text: 'New password (8 characters or more)' }),
      pass,
      el('button', { class: 'btn', type: 'submit', text: 'Save password' }),
      status
    ]);

    document.getElementById('shopHeader').appendChild(el('div', { class: 'wrap' }, [
      el('a', { class: 'logo', href: '../index.html' }, [
        el('img', { src: '../favicon.svg', alt: '' }),
        el('span', { text: 'Shop office' })
      ]),
      el('nav', { class: 'nav', 'aria-label': 'Shop office' }, [
        link('sales.html', 'Sales'),
        link('requests.html', 'Requests'),
        el('details', { class: 'account' }, [
          el('summary', { text: 'Account' }),
          el('div', { class: 'account-panel' }, [
            el('p', { class: 'muted', text: email }),
            form,
            el('button', {
              class: 'btn line', type: 'button', text: 'Sign out',
              onclick: function () { db.auth.signOut().then(function () { location.href = 'index.html'; }); }
            })
          ])
        ])
      ])
    ]));
  }

  // Resolves only for a signed-in shop member; everyone else is sent away.
  function requireMember(current) {
    var main = document.querySelector('main');
    return db.auth.getSession().then(function (r) {
      var session = r.data && r.data.session;
      if (!session) {
        location.replace('index.html');
        return new Promise(function () {});
      }
      return db.from('shop_members').select('user_id').then(function (m) {
        header(current, session.user.email);
        if (m.error || !m.data.length) {
          var why = m.error
            ? 'Couldn’t reach the database. Try again in a minute.'
            : 'This account isn’t on the shop list yet.';
          main.replaceChildren(el('div', { class: 'wrap' }, [el('p', { class: 'form-status err', text: why })]));
          return new Promise(function () {});
        }
        main.hidden = false;
        return session;
      });
    });
  }

  window.Shop = { db: db, el: el, say: say, requireMember: requireMember };
})();
