
/* ============ TOURNAMENT RESULTS: filled in by the game (index.html -> hlResults message) ============
   data = { me:'club-id', inTop:true|false, foot:'text', top:[gold,silver,bronze], rows:[{label,a,b,sa,sb}], crest:'data:...' }
   every team = { id, name, nick, logo:'data-uri or empty', f:'css filter for the crest when there is no logo' }
   My tile is GREEN when my club is in the top 3, RED otherwise. */
(function () {
  var rowsEl = document.getElementById('rows'), footEl = document.getElementById('foot'), coinsEl = document.getElementById('coins'),
      stage = document.getElementById('stage'), D = null;
  var COL = {
    red:   { bar: 'linear-gradient(90deg, rgba(122,14,44,0.94), rgba(74,12,56,0.88))', line: '#ff4d6a', glow: 'rgba(255,77,106,0.45)', ring: 'rgba(255,77,106,0.6)', badge: '#d4203f' },
    green: { bar: 'linear-gradient(90deg, rgba(8,102,62,0.94), rgba(10,72,62,0.88))', line: '#3dff9a', glow: 'rgba(61,255,154,0.42)', ring: 'rgba(61,255,154,0.6)', badge: '#12a862' }
  };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* a club logo exactly as it is (no circle / frame). 'glow' is a CSS filter that outlines the logo's own shape (your tile colour, or gold / silver / bronze on the podium) */
  function badge(t, size, cls, glow) {
    var img = !t ? '' : t.logo
      ? '<img src="' + t.logo + '" alt="" style="width:100%;height:100%;object-fit:contain;display:block;filter:' + (glow || 'none') + '">'
      : '<img src="' + (D.crest || '') + '" alt="" style="width:100%;height:100%;object-fit:contain;display:block;filter:' + (glow ? glow + ' ' : '') + (t.f || '') + '">';
    return '<div class="' + (cls || '') + '" title="' + esc(t ? t.name : '') + '" style="position:relative;flex:none;width:' + size + 'px;height:' + size + 'px;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.35))">' + img + '</div>';
  }
  function render() {
    if (!D) return;
    var h = '';
    D.rows.forEach(function (r, i) {
      var mineA = !!r.mine && r.a && r.a.id === D.me, mineB = !!r.mine && r.b && r.b.id === D.me, mine = mineA || mineB, c = COL[D.inTop ? 'green' : 'red'];
      var aw = r.sa > r.sb, ring = function (m) { return m ? 'drop-shadow(0 0 3px ' + c.line + ') drop-shadow(0 0 12px ' + c.ring + ')' : null; };
      h += '<div class="row" style="animation-delay:' + (0.05 + i * 0.07).toFixed(2) + 's;position:relative;height:88px;display:flex;align-items:center;justify-content:space-between">';
      h += mine
        ? '<div class="bar" style="position:absolute;left:24px;right:24px;top:6px;bottom:6px;border-radius:14px;background:' + c.bar + ';border:2px solid ' + c.line + ';box-shadow:0 0 24px ' + c.glow + ',0 8px 24px rgba(0,0,0,0.25)"></div>'
        : '<div class="bar" style="position:absolute;left:24px;right:24px;top:8px;bottom:8px;border-radius:14px;background:linear-gradient(90deg,rgba(18,8,64,0.88),rgba(24,10,70,0.80));border:1px solid rgba(255,255,255,0.10);box-shadow:0 8px 24px rgba(0,0,0,0.25)"></div>';
      if (mine) h += '<div style="position:absolute;' + (mineA ? 'left' : 'right') + ':112px;top:50%;transform:translateY(-50%);height:26px;padding:0 12px;display:flex;align-items:center;border-radius:13px;background:' + c.badge + ';font-size:13px;font-weight:800;letter-spacing:1.5px">YOU</div>';
      h += badge(r.a, 84, aw ? 'win' : '', ring(mineA));
      h += '<div style="position:relative;text-align:center">' +
           '<div style="position:absolute;left:50%;top:-17px;transform:translateX(-50%);white-space:nowrap;font-size:11px;font-weight:700;letter-spacing:2.5px;opacity:.7">' + esc(r.label) + '</div>' +
           '<div style="font-size:46px;font-weight:800;font-style:italic;letter-spacing:2px;margin-top:6px"><span class="num' + (aw ? '' : ' l') + '" style="--t:' + (r.sa | 0) + '"></span> - <span class="num' + (aw ? ' l' : '') + '" style="--t:' + (r.sb | 0) + '"></span></div></div>';
      h += badge(r.b, 84, aw ? '' : 'win', ring(mineB));
      h += '</div>';
    });
    rowsEl.innerHTML = h;
    footEl.textContent = D.foot || 'TOURNAMENT COMPLETE';
    /* podium: gold (middle, tallest), silver (left), bronze (right) - same positions as the original design */
    var T = D.top || [], g = T[0], s = T[1], b = T[2];
    function nm(t, left, top, size, weight, color, delay) {
      if (!t) return '';
      var long = (t.nick || '').length > 9, you = t.id === D.me;
      return '<div class="late" style="animation-delay:' + delay + 's;position:absolute;left:' + left + 'px;top:' + top + 'px;width:180px;text-align:center;font-size:' + (long ? size - 4 : size) + 'px;font-weight:' + weight + ';letter-spacing:1px;' + (color ? 'color:' + color : '') + '">' +
        esc((t.nick || t.name || '').toUpperCase()) + (you ? '<div style="font-size:12px;font-weight:800;letter-spacing:2px;color:#3dff9a;margin-top:2px">YOU</div>' : '') + '</div>';
    }
    function coin(t, size, left, top, delay, glow) {
      if (!t) return '';
      return '<div class="drop" style="animation-delay:' + delay + 's;position:absolute;left:' + left + 'px;top:' + top + 'px;width:' + size + 'px;height:' + size + 'px">' + badge(t, size, '', glow) + '</div>';
    }
    coinsEl.innerHTML =
      coin(g, 132, 244, 12, 1.0, 'drop-shadow(0 0 3px rgba(255,214,90,0.95)) drop-shadow(0 0 16px rgba(255,200,40,0.65))') +
      coin(s, 96, 105, 130, 1.4, 'drop-shadow(0 0 3px rgba(225,233,246,0.9)) drop-shadow(0 0 12px rgba(190,205,230,0.5))') +
      coin(b, 86, 438, 167, 1.7, 'drop-shadow(0 0 3px rgba(255,170,110,0.9)) drop-shadow(0 0 12px rgba(235,130,60,0.5))') +
      nm(s, 63, 584, 18, 700, '', 2.0) + nm(g, 220, 584, 22, 800, '#ffd45a', 1.8) + nm(b, 390, 584, 18, 700, '', 2.2);
  }
  /* ---- talking to the game ---- */
  function act(a) { if (window.parent !== window) parent.postMessage({ hlResAct: a }, '*'); else if (a === 'menu') location.href = 'menu.html'; }
  document.getElementById('again').addEventListener('click', function () { act('again'); });
  document.getElementById('menu').addEventListener('click', function () { act('menu'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); act('menu'); }
    else if (e.key === 'Enter' && document.activeElement !== document.getElementById('menu')) { e.preventDefault(); act('again'); }
  });
  stage.style.transition = 'opacity .45s ease';
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.hlResults) { D = d.hlResults; render(); stage.style.opacity = '0'; }
    else if (d.hlIn) { render(); void stage.offsetWidth; stage.style.opacity = '1'; try { document.getElementById('again').focus(); } catch (x) {} }   /* re-render = the animations play again */
    else if (d.hlOut) { stage.style.opacity = '0'; setTimeout(function () { parent.postMessage({ hlOutDone: 1 }, '*'); }, 480); }
  });
  /* opened on its own (not inside the game): show demo data so the design can be previewed */
  if (window.parent === window) {
    var T = function (id, n, f) { return { id: id, name: n, nick: n.split(' ').pop(), logo: '', f: f }; };
    var a = T('a', 'Golden Hawks', ''), b = T('b', 'Lime Cobras', 'hue-rotate(71deg)'), c = T('c', 'Aqua Sharks', 'hue-rotate(166deg)'), m = T('me', 'My Club', 'hue-rotate(300deg)');
    D = { me: 'me', inTop: true, foot: 'FINISHED THIRD', crest: '', top: [a, b, m], rows: [{ label: 'FINAL', a: a, b: b, sa: 54, sb: 49 }, { label: 'SEMIFINAL', a: a, b: c, sa: 50, sb: 41 }, { label: '3RD PLACE', a: m, b: c, sa: 47, sb: 44 }] };
    render();
  }
})();
