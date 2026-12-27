/* Static test asset: shows on which page this file is executed.
   It makes no network requests. ?read=<cookie> shows a masked value on screen only.
   ?set=<cookie>&value=<text> writes a test cookie that expires after 10 minutes. */
(function () {
  'use strict';
  var me = document.currentScript;
  var src = new URL(me && me.src ? me.src : location.href);
  var q = src.searchParams;
  var domain = '.' + location.hostname.split('.').slice(-2).join('.');

  function cookie(name) {
    var hit = document.cookie.split('; ').filter(function (c) { return c.indexOf(name + '=') === 0; })[0];
    return hit ? hit.slice(name.length + 1) : '';
  }
  function write(name, value, age) {
    document.cookie = name + '=' + value + '; path=/; domain=' + domain + '; max-age=' + age + '; secure; samesite=lax';
  }

  var lines = ['External script executed on ' + location.origin + location.pathname,
               'Script loaded from ' + src.origin + src.pathname];
  var read = q.get('read');
  if (read) {
    var v = cookie(read);
    lines.push(read + ': ' + (v ? v.slice(0, 4) + '********  (' + v.length + ' characters, readable by script)' : 'not present'));
  }
  var set = q.get('set');
  if (set) {
    write(set, encodeURIComponent(q.get('value') || ''), 600);
    lines.push('Test cookie ' + set + ' written for ' + domain + ' (expires in 10 minutes)');
  }

  function show() {
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;z-index:2147483647;top:0;left:0;right:0;padding:14px 18px;background:#b00020;color:#fff;font:bold 15px/1.5 monospace;white-space:pre-wrap;text-align:left';
    box.textContent = lines.join('\n');
    var drop = q.get('drop') || set;
    if (drop) {
      var b = document.createElement('button');
      b.textContent = 'Remove test cookie ' + drop;
      b.style.cssText = 'display:block;margin-top:8px;padding:4px 10px;font:inherit;color:#b00020;background:#fff;border:0;cursor:pointer';
      b.onclick = function () { write(drop, '', 0); b.textContent = 'Removed'; };
      box.appendChild(b);
    }
    document.documentElement.appendChild(box);
  }
  show();
}());
