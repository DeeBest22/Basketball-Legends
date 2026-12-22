
(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.btn'));
  var selected = 0;

  function select(i) {
    selected = (i + buttons.length) % buttons.length;
    buttons.forEach(function (b, n) {
      b.parentElement.classList.toggle('is-selected', n === selected);
    });
  }

  buttons.forEach(function (button, i) {
    button.addEventListener('pointerenter', function () { select(i); });
    button.addEventListener('focus', function () { select(i); });
    button.addEventListener('click', function () {
      select(i);
      // Hook your game here: listen for "hooplegends:select" on window
      window.dispatchEvent(new CustomEvent('hooplegends:select', { detail: { action: button.dataset.action } }));
    });
  });

  document.addEventListener('keydown', function (e) {
    var step = { ArrowDown: 1, s: 1, S: 1, ArrowUp: -1, w: -1, W: -1 }[e.key];
    if (step) {
      e.preventDefault();
      select(selected + step);
      buttons[selected].focus();
    } else if (e.key === 'Enter' && document.activeElement === document.body) {
      e.preventDefault();
      buttons[selected].click();
    }
  });
})();
