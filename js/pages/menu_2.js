
/* bridge to the game (index.html) */
window.addEventListener('hooplegends:select',function(e){parent.postMessage({hlMenu:e.detail.action},'*')});
