
/* bridge to the game page (index.html): menu clicks / Esc go up as messages, live score + stats come down */
window.addEventListener('hooplegends:pause',function(e){var a=e.detail.action;if(a==='controls'){toggleCtl();return}parent.postMessage({hlPause:a},'*')});
window.addEventListener('message',function(e){var d=e.data||{};if(d.hlData&&window.HoopLegendsPause)HoopLegendsPause.setData(d.hlData);if(d.hlFocus){var c=document.getElementById('ctl');if(c)c.hidden=true;var s=document.querySelector('.stats:not(#ctl)');if(s)s.style.display='';window.focus()}});
var CTL=[['\u2190 \u2192','Move'],['\u2191 / Space / W','Jump'],['Double-tap \u2190 \u2192','Sprint'],['X / F','Shoot'],['B','Toggle dribble'],['Q','Lightning Surge'],['E','Time Warp'],['S','Gravity Well'],['A','Stone Hoop'],['Z','Teleport Dunk'],['R','High-Jump Rocket'],['N','New game'],['Esc / P','Pause']];
var ctl=document.createElement('aside');ctl.className='stats';ctl.id='ctl';ctl.hidden=true;ctl.style.top='calc(250 * var(--u))';
ctl.innerHTML='<h2>CONTROLS</h2>'+CTL.map(function(r){return '<div class="row" style="margin-top:calc(5 * var(--u))"><div class="top" style="grid-template-columns:1fr 1fr"><b style="font-size:calc(19 * var(--u))">'+r[0]+'</b><em style="text-align:right">'+r[1]+'</em></div></div>'}).join('');
document.querySelector('.screen').appendChild(ctl);
function toggleCtl(){ctl.hidden=!ctl.hidden;document.querySelector('.stats:not(#ctl)').style.display=ctl.hidden?'':'none'}
