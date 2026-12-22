
(function(){var root=document.querySelector('main.screen'),DUR=820;
function enter(r){r.classList.remove('t-anim');r.classList.add('t-off');void r.offsetWidth;r.classList.add('t-anim');r.classList.remove('t-off');setTimeout(function(){r.classList.remove('t-anim')},DUR+200)}
function leave(r,cb){r.classList.add('t-anim');void r.offsetWidth;r.classList.add('t-off');setTimeout(function(){r.classList.remove('t-anim');if(cb)cb()},DUR)}
window.addEventListener('message',function(e){var d=e.data||{};if(d.hlIn)enter(root);else if(d.hlOut)leave(root,function(){parent.postMessage({hlOutDone:1},'*')})});
window.addEventListener('load',function(){setTimeout(function(){enter(root)},250)});
})();
