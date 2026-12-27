/* Static test asset: shows on which page this file is executed and what a script can reach there.
   Everything is displayed on screen in masked form. No data leaves the page it runs on.
   ?read=<cookie>                      masked cookie value
   ?json=<path>&at=<key>&show=<a,b>    reads a JSON object from the same site, shows the named fields masked
   &edit=<field>&to=<x,y>              writes the object back with one field changed, reads it again, restores it
   ?set=<cookie>&value=<text>          writes a test cookie that expires after 10 minutes
   ?drop=<cookie>                      button that removes the test cookie */
(function () {
  'use strict';
  var me = document.currentScript;
  var src = new URL(me && me.src ? me.src : location.href);
  var q = src.searchParams;
  var domain = '.' + location.hostname.split('.').slice(-2).join('.');
  var lines = ['External script executed on ' + location.origin + location.pathname,
               'Script loaded from ' + src.origin + src.pathname];
  var box = document.createElement('div');
  var text = document.createElement('div');

  function draw() { text.textContent = lines.join('\n'); }
  function add(line) { lines.push(line); draw(); }
  function cookie(name) {
    var hit = document.cookie.split('; ').filter(function (c) { return c.indexOf(name + '=') === 0; })[0];
    return hit ? hit.slice(name.length + 1) : '';
  }
  function write(name, value, age) {
    document.cookie = name + '=' + value + '; path=/; domain=' + domain + '; max-age=' + age + '; secure; samesite=lax';
  }
  function mask(v) {
    v = v === undefined || v === null ? '' : String(v);
    if (!v) return '(empty)';
    return v[0] + '***' + (v.indexOf('@') > 0 ? v.slice(v.indexOf('@')) : '');
  }
  function url() { return new URL(q.get('json'), location.origin); }
  function get() {
    return fetch(url(), { headers: { Accept: 'application/json' } }).then(function (r) {
      return r.ok ? r.json().then(function (d) {
        (q.get('at') || '').split('.').filter(Boolean).forEach(function (k) { d = d[k]; });
        return { status: r.status, data: d };
      }) : { status: r.status, data: null };
    });
  }
  function post(data) {
    return fetch(url(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) { return r.status; });
  }
  function withField(data, field, value) {
    var copy = Object.assign({}, data);
    copy[field] = value;
    return copy;
  }
  function edit(data) {
    var field = q.get('edit'), before = data[field] || '';
    var next = (q.get('to') || '').split(',').filter(function (v) { return v !== before; })[0];
    add(field + ' before: ' + (before || '(empty)'));
    return post(withField(data, field, next)).then(function (s) {
      return get().then(function (r) { add(field + ' changed by the script (HTTP ' + s + '): ' + (r.data[field] || '(empty)')); });
    }).then(function () { return post(withField(data, field, before)); }).then(function (s) {
      return get().then(function (r) { add(field + ' restored (HTTP ' + s + '): ' + (r.data[field] || '(empty)')); });
    });
  }

  box.style.cssText = 'position:fixed;z-index:2147483647;top:0;left:0;right:0;padding:14px 18px;background:#b00020;color:#fff;font:bold 15px/1.5 monospace;white-space:pre-wrap;text-align:left';
  box.appendChild(text);
  document.documentElement.appendChild(box);
  draw();

  var read = q.get('read');
  if (read) {
    var v = cookie(read);
    add(read + ': ' + (v ? v.slice(0, 4) + '********  (' + v.length + ' characters, readable by script)' : 'not present'));
  }
  var set = q.get('set');
  if (set) {
    write(set, encodeURIComponent(q.get('value') || ''), 600);
    add('Test cookie ' + set + ' written for ' + domain + ' (expires in 10 minutes)');
  }
  var drop = q.get('drop') || set;
  if (drop) {
    var b = document.createElement('button');
    b.textContent = 'Remove test cookie ' + drop;
    b.style.cssText = 'display:block;margin-top:8px;padding:4px 10px;font:inherit;color:#b00020;background:#fff;border:0;cursor:pointer';
    b.onclick = function () { write(drop, '', 0); b.textContent = 'Removed'; };
    box.appendChild(b);
  }
  if (q.get('json')) {
    get().then(function (r) {
      if (!r.data) { add('Account data: HTTP ' + r.status + ' (not signed in)'); return null; }
      add('Account data (HTTP ' + r.status + '): ' + (q.get('show') || '').split(',').map(function (k) { return k + ' ' + mask(r.data[k]); }).join(', '));
      return q.get('edit') ? edit(r.data) : null;
    }).catch(function (e) { add('Error: ' + e.message); }).then(function () { box.setAttribute('data-done', '1'); });
  } else {
    box.setAttribute('data-done', '1');
  }
}());
