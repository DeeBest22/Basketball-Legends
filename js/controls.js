// ---- controls ----
{const $=id=>document.getElementById(id);
 const act=(id,fn)=>{const el=$(id);if(!el)return;el.addEventListener('pointerdown',e=>{fn();e.preventDefault()})};
 act('bc',()=>playerSteal());
 act('bn',()=>newGame());
 const kb=$('bk'),vb=$('bv');
 if(kb)kb.addEventListener('pointerdown',e=>{CLN.en=!CLN.en;kb.textContent='Clone: '+(CLN.en?'ON':'OFF');newGame();e.preventDefault()});
 if(vb)vb.addEventListener('pointerdown',e=>{CLN.lvl=(CLN.lvl+1)%LV.length;vb.textContent='Level: '+LV[CLN.lvl].name;e.preventDefault()});
}
newGame();

