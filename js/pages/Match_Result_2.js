
/* MATCH RESULT: filled in by the game (index.html -> hlMatch message).
   data = { a:{name,logo,pts,sub,crest}, b:{...}, label:'FULL TIME', next:true|false, stats:[[label,aVal,bVal],...] }  (a = you, b = opponent) */
(function () {
  var $ = function (i) { return document.getElementById(i); }, D = null, pg = $('pg');
  function pct(v, m) { return (m > 0 ? Math.max(4, v / m * 80) : 0).toFixed(2) + '%'; }
  function render() {
    if (!D) return;
    var aw = D.a.pts > D.b.pts, tie = D.a.pts === D.b.pts, A = D.a, B = D.b;
    [['A', A, aw || tie], ['B', B, !aw || tie]].forEach(function (x) {
      var k = x[0], t = x[1], w = x[2], img = $('logo' + k);
      if (t.logo) img.src = t.logo; img.style.visibility = t.logo ? 'visible' : 'hidden'; img.classList.toggle('win', w);
      $('n' + k).textContent = (t.name || '').toUpperCase(); $('g' + k).textContent = t.sub || '';
      $('s' + k.toLowerCase()).style.setProperty('--t', t.pts | 0); $('s' + k.toLowerCase()).style.opacity = w ? 1 : .6;
      $('t' + k).style.opacity = w ? 1 : .85;
    });
    $((aw ? 'tA' : 'tB')).appendChild($('wn')); $('wn').style.display = tie ? 'none' : 'flex';   // the WINNER badge goes to the winning side
    $('ft').textContent = D.label || 'FULL TIME';
    $('nxt').textContent = D.next ? 'NEXT' : 'PLAY AGAIN';
    var h = '<h2>MATCH STATS <span>' + (D.label || 'FULL TIME') + '</span></h2>';
    (D.stats || []).forEach(function (r) {
      var m = Math.max(r[1], r[2], 1);
      h += '<div class="row ' + (r[1] > r[2] ? 'lead-home' : r[2] > r[1] ? 'lead-away' : '') + '"><div class="top"><b>' + r[1] + (r[3] || '') + '</b><em>' + r[0] + '</em><b>' + r[2] + (r[3] || '') + '</b></div><div class="bars"><span><i style="--w:' + pct(r[1], m) + '"></i></span><span><i style="--w:' + pct(r[2], m) + '"></i></span></div></div>';
    });
    $('stats').innerHTML = h;
  }
  function replay() {   // re-attach every animation (the swipe plays again)
    pg.style.display = 'none'; void pg.offsetWidth; pg.style.display = '';
  }
  function act(a) { if (window.parent !== window) parent.postMessage({ hlMatchAct: a }, '*'); else if (a === 'menu') location.href = 'menu.html'; }
  $('next').addEventListener('click', function () { act('next'); });
  $('menu').addEventListener('click', function () { act('menu'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && document.activeElement !== $('menu')) { e.preventDefault(); act('next'); }
    else if (e.key === 'Escape') { e.preventDefault(); act('menu'); }
  });
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.hlMatch) { D = d.hlMatch; render(); pg.style.visibility = 'hidden'; }
    else if (d.hlIn) { render(); pg.classList.remove('leave'); pg.style.visibility = 'visible'; replay(); try { $('next').focus(); } catch (x) {} }
    else if (d.hlOut) { pg.classList.add('leave'); setTimeout(function () { parent.postMessage({ hlOutDone: 1 }, '*'); }, 560); }
  });
  if (window.parent === window) {   // opened on its own: demo data
    D = { label: 'FULL TIME', next: true, a: { name: 'Golden Hawks', pts: 31, sub: 'YOU' }, b: { name: 'Lime Cobras', pts: 27, sub: 'RIVAL - MEDIUM' },
      stats: [['Field goals', 14, 12], ['Shots', 22, 25], ['3-pointers', 3, 2], ['Shooting %', 64, 48, '%']] };
    render();
  }
})();
