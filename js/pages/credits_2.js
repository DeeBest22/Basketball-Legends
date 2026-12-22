
(function () {
  var scroller = document.getElementById('scroller');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function initials(name) {
    return String(name).trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
  }

  CREDITS.forEach(function (g) {
    var group = el('div', 'group');
    group.appendChild(el('h2', null, g.title.toUpperCase()));
    var cards = el('div', 'cards');
    g.people.forEach(function (p) {
      var card = el('div', 'card');
      var av = el('div', 'avatar');
      if (p.photo) {
        var img = new Image();
        img.alt = '';
        img.onerror = function () { av.textContent = initials(p.name); img.remove(); };
        img.src = p.photo;
        av.appendChild(img);
      } else {
        av.textContent = initials(p.name);
      }
      var who = el('div', 'who');
      who.appendChild(el('div', 'name', p.name));
      who.appendChild(el('div', 'role', p.role));
      card.appendChild(av);
      card.appendChild(who);
      cards.appendChild(card);
    });
    group.appendChild(cards);
    scroller.appendChild(group);
  });

  var thanks = el('div', 'group thanks');
  thanks.appendChild(el('h2', null, 'SPECIAL THANKS'));
  THANKS.forEach(function (t) { thanks.appendChild(el('p', null, t)); });
  scroller.appendChild(thanks);

  var fin = el('div', 'finale');
  fin.appendChild(el('div', 'big', 'THANKS FOR PLAYING!'));
  fin.appendChild(el('div', 'small', 'Hoop Legends \u00A9 2026 Arclight Studios'));
  scroller.appendChild(fin);

  /* ---------- auto-roll (stops when you scroll, resumes after a pause) ---------- */
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rolling = false, pos = 0, last = 0, idle = null;

  function atEnd() { return scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 2; }
  function startRoll() { if (reduce || atEnd()) return; pos = scroller.scrollTop; last = 0; rolling = true; }
  function userTouched() {
    rolling = false;
    clearTimeout(idle);
    idle = setTimeout(startRoll, 4000);
  }
  function tick(t) {
    if (rolling) {
      if (!last) last = t;
      pos += scroller.clientHeight * 0.075 * ((t - last) / 1000);
      scroller.scrollTop = pos;
      if (atEnd()) rolling = false;
    }
    last = t;
    requestAnimationFrame(tick);
  }
  ['wheel', 'touchstart', 'pointerdown'].forEach(function (ev) {
    scroller.addEventListener(ev, userTouched, { passive: true });
  });
  requestAnimationFrame(tick);

  /* ---------- navigation ---------- */
  var root = document.querySelector('main.screen'), DUR = 820;
  function enter(r) { r.classList.remove('t-anim'); r.classList.add('t-off'); void r.offsetWidth; r.classList.add('t-anim'); r.classList.remove('t-off'); setTimeout(function () { r.classList.remove('t-anim'); }, DUR + 200); }
  function leave(r, cb) { r.classList.add('t-anim'); void r.offsetWidth; r.classList.add('t-off'); setTimeout(function () { r.classList.remove('t-anim'); if (cb) cb(); }, DUR); }

  var back = document.getElementById('back');
  var leaving = false;
  function goBack() {
    if (leaving) return;
    if (window.parent !== window) {
      /* inside the game: let index.html decide what happens (see notes) */
      parent.postMessage({ hlMenu: 'credits-back' }, '*');
    } else {
      leaving = true;
      leave(root, function () { location.href = 'menu.html'; });
    }
  }
  back.addEventListener('click', goBack);

  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); goBack(); }
    else if (k === 'Enter' && document.activeElement === document.body) { e.preventDefault(); goBack(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S' || k === 'ArrowUp' || k === 'w' || k === 'W') {
      e.preventDefault();
      userTouched();
      var dir = (k === 'ArrowDown' || k === 's' || k === 'S') ? 1 : -1;
      scroller.scrollBy({ top: dir * scroller.clientHeight * 0.35, behavior: 'smooth' });
    }
  });

  /* same messages the menu understands, so the game can fly this screen in and out */
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.hlIn) { enter(root); setTimeout(startRoll, 1800); }
    else if (d.hlOut) leave(root, function () { parent.postMessage({ hlOutDone: 1 }, '*'); });
  });
  window.addEventListener('load', function () {
    setTimeout(function () { enter(root); }, 250);
    setTimeout(startRoll, 2200);
  });
})();
