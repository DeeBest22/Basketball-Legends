
(function () {
  /* ====== Feed your game's data in here (or call HoopLegendsPause.setData) ====== */
  var data = {
    home: { score: 0 },
    away: { score: 2 },
    clock: '1:54',
    stats: [
      { label: 'Field goal %', home: 51, away: 44, unit: '%' },
      { label: '3-pointers',   home: 7,  away: 5 },
      { label: 'Rebounds',     home: 22, away: 25 },
      { label: 'Assists',      home: 14, away: 9 },
      { label: 'Steals',       home: 6,  away: 4 }
    ]
  };
  var OPTIONS = [
    { id: 'resume',   label: 'Resume',    icon: '<path d="M8 5l12 7-12 7z"/>' },
    { id: 'controls', label: 'Controls',  icon: '<rect x="2.5" y="7" width="19" height="10" rx="5"/><path d="M7.5 10v4M5.5 12h4"/><circle cx="15.5" cy="11" r="1"/><circle cx="18" cy="13" r="1"/>' },
    { id: 'menu',     label: 'Main Menu', icon: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>' }
  ];

  /* ---- 7-segment display (lit digits over dim ghost "8"s) ---- */
  var T = 9;
  function H(x0, x1, y) { return [[x0, y], [x0 + T / 2, y - T / 2], [x1 - T / 2, y - T / 2], [x1, y], [x1 - T / 2, y + T / 2], [x0 + T / 2, y + T / 2]]; }
  function V(x, y0, y1) { return [[x, y0], [x + T / 2, y0 + T / 2], [x + T / 2, y1 - T / 2], [x, y1], [x - T / 2, y1 - T / 2], [x - T / 2, y0 + T / 2]]; }
  var SEG = { a: H(9, 51, 5), g: H(9, 51, 50), d: H(9, 51, 95), f: V(5, 8, 47), b: V(55, 8, 47), e: V(5, 53, 92), c: V(55, 53, 92) };
  var DIGIT = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  var pts = function (p) { return p.map(function (q) { return q[0] + ',' + q[1]; }).join(' '); };
  function sevenSeg(slots, cls) {
    var x = 0, g = '';
    slots.forEach(function (c, i) {
      if (c === ':') {
        g += '<circle cx="' + (x + 12) + '" cy="33" r="5.5" fill="#fff"/><circle cx="' + (x + 12) + '" cy="68" r="5.5" fill="#fff"/>';
        x += 24 + 14; return;
      }
      var on = DIGIT[c] || '';
      Object.keys(SEG).forEach(function (k) {
        g += '<polygon points="' + pts(SEG[k]) + '" transform="translate(' + x + ' 0)" fill="' + (on.indexOf(k) >= 0 ? '#fff' : 'rgba(140,200,255,.17)') + '"/>';
      });
      x += 60 + 14;
    });
    var w = x - 14 + 16;
    return '<svg class="seg ' + cls + '" viewBox="0 0 ' + w + ' 100" aria-hidden="true"><g transform="translate(14 0) skewX(-8)">' + g + '</g></svg>';
  }
  function scoreSlots(n) { var s = String(Math.max(0, n | 0)); while (s.length < 2) s = ' ' + s; return s.split(''); }
  function clockSlots(t) {
    var p = String(t).split(':'), m = p[0] || '0', sec = (p[1] || '00');
    while (m.length < 2) m = ' ' + m;
    while (sec.length < 2) sec = '0' + sec;
    return m.split('').concat([':'], sec.split(''));
  }

  var $ = function (id) { return document.getElementById(id); };
  var menu = $('menu'), selected = 0, items = [];

  function emit(action) { window.dispatchEvent(new CustomEvent('hooplegends:pause', { detail: { action: action } })); }

  function select(i) {
    selected = (i + OPTIONS.length) % OPTIONS.length;
    items.forEach(function (li, n) {
      li.classList.toggle('on', n === selected);
      li.firstChild.setAttribute('aria-checked', 'false');
      li.firstChild.tabIndex = n === selected ? 0 : -1;
    });
  }

  OPTIONS.forEach(function (o, i) {
    var li = document.createElement('li');
    li.className = 'item';
    li.setAttribute('role', 'none');
    li.innerHTML = '<button type="button" class="opt" role="menuitem"><span class="lbl">' + o.label + '</span><span class="key" aria-hidden="true">' + (i + 1) + '</span></button>';
    var b = li.firstChild;
    b.addEventListener('pointerenter', function () { select(i); });
    b.addEventListener('focus', function () { select(i); });
    b.addEventListener('click', function () { select(i); emit(o.id); });
    menu.appendChild(li); items.push(li);
  });

  function render() {
    $('homeScore').innerHTML = sevenSeg(scoreSlots(data.home.score), 'score l');
    $('awayScore').innerHTML = sevenSeg(scoreSlots(data.away.score), 'score r');
    $('clockWrap').innerHTML = sevenSeg(clockSlots(data.clock), 'time');
    var html = '';
    data.stats.forEach(function (s) {
      var max = Math.max(s.home, s.away, 1) * 1.25, u = s.unit || '';
      html += '<div class="row ' + (s.home > s.away ? 'lead-home' : s.away > s.home ? 'lead-away' : '') + '">' +
        '<div class="top"><b>' + s.home + u + '</b><em>' + s.label + '</em><b>' + s.away + u + '</b></div>' +
        '<div class="bars"><span><i style="--w:' + (s.home / max * 100) + '%"></i></span><span><i style="--w:' + (s.away / max * 100) + '%"></i></span></div></div>';
    });
    $('rows').innerHTML = html;
  }

  window.HoopLegendsPause = { setData: function (d) { for (var k in d) data[k] = d[k]; render(); } };
  render(); select(0);

  document.addEventListener('keydown', function (e) {
    var k = e.key, step = { ArrowDown: 1, s: 1, S: 1, ArrowUp: -1, w: -1, W: -1 }[k];
    if (k === 'Escape' || k === 'p' || k === 'P') { e.preventDefault(); emit('resume'); }
    else if (step) { e.preventDefault(); select(selected + step); items[selected].firstChild.focus(); }
    else if (/^[1-9]$/.test(k) && OPTIONS[k - 1]) { e.preventDefault(); select(k - 1); emit(OPTIONS[k - 1].id); }
    else if (k === 'Enter' && document.activeElement === document.body) { e.preventDefault(); emit(OPTIONS[selected].id); }
  });
})();
