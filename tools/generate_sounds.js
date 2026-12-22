// Run ONCE on your own computer (Node 18+):   ELEVENLABS_API_KEY=your_key node tools/generate_sounds.js
// It calls the ElevenLabs Sound Effects API and saves mp3 files into ../sounds/. Existing files are skipped (delete one to regenerate it).
const fs=require('fs'),path=require('path');
const KEY=process.env.ELEVENLABS_API_KEY;if(!KEY){console.error('Set ELEVENLABS_API_KEY first');process.exit(1)}
const out=path.join(__dirname,'..','sounds');fs.mkdirSync(out,{recursive:true});
const S=[ // [file, seconds, prompt]
['crowd_loop_1',20,'seamless looping ambient basketball arena crowd, constant cheering, clapping and murmuring, excited fans, steady energy, no music'],
['cheer_score_1',4,'huge basketball arena crowd erupting in loud celebration after a basket, rowdy cheering, screaming, clapping, stomping'],
['cheer_score_2',4,'rowdy stadium crowd going wild, people celebrating and shouting, roaring applause after a big score'],
['crowd_groan_1',2.5,'basketball crowd disappointed groan and "ooh" after a missed shot'],
['near_miss_1',2.5,'basketball arena crowd collective gasp and "ooooh" as a shot rattles the rim and misses, thousands of fans, rising then dropping disappointed sigh, no words'],
['near_miss_2',2.5,'crowd reacts to a near miss at a basketball game, sharp collective inhale then a groaning "aww", big indoor arena'],
['bounce_1',0.6,'single basketball bounce on a hardwood gym floor, solid thump'],
['bounce_2',0.6,'single basketball bounce on a polished wooden court, deep thud'],
['dribble_1',0.4,'basketball dribble bounce on wooden floor, short and crisp'],
['dribble_2',0.4,'basketball dribble hit on hardwood court, tight punchy thump'],
['rim_hit_1',1.2,'basketball hitting the metal rim, loud clang with ringing vibration'],
['rim_hit_2',1.2,'basketball bouncing off the front of a metal hoop rim, rattling clang'],
['rim_hit_3',1.2,'basketball rattling around the hoop rim, metallic clank'],
['board_hit_1',1,'basketball smacking a glass backboard, heavy thud'],
['board_hit_2',1,'basketball banging off a backboard, dull thump with slight rattle'],
['swish_1',1.2,'perfect basketball swish through a net, clean, nothing but net'],
['swish_2',1.2,'quick basketball swish through the hoop net, crisp cloth-like sound'],
['rim_in_1',1.6,'basketball hits the rim, rattles, then drops through the net with a swish'],
['rim_in_2',1.6,'basketball bounces on the rim twice then falls through the net'],
['bank_in_1',1.4,'basketball hits the backboard with a thud then drops through the net swish'],
['dunk_slam_1',1.8,'powerful basketball slam dunk, rim shaking hard, metal clang and net snap'],
['dunk_slam_2',1.8,'thunderous two-hand basketball dunk, rim rattling, backboard thump'],
['shot_release_1',0.5,'soft quick air whoosh of a basketball leaving the hand on a jump shot'],
['whistle_1',1.2,'referee whistle blast, single sharp tweet, indoor basketball gym'],
['steal_swipe_1',0.7,'fast smooth whoosh swipe, hand slapping at a ball, stylish air swish'],
['steal_swipe_2',0.7,'quick sleek swipe whoosh with a light slap'],
['slap_hit_1',0.6,'sharp hand slap hitting a basketball, crisp smack'],
['stun_1',1.2,'dazed wobble sound effect, short cartoon stun ring'],
['buzzer_1',1.8,'loud basketball arena end-of-game buzzer'],
['tick_1',0.4,'short clean countdown beep'],
['jump_1',0.5,'light sneaker squeak and push-off on a gym floor'],
['land_1',0.5,'sneakers landing on a hardwood court, short thud and squeak'],
['sprint_1',0.8,'fast burst of sneaker squeaks and air whoosh on a basketball court'],
['powerup_1',1.2,'energetic magical power-up activation sound, rising sparkle whoosh'],
['pickup_1',0.4,'player scooping up a loose basketball from the floor, quick grab'],
['click_1',0.3,'soft clean UI click']];
(async()=>{for(const[f,d,p]of S){const fp=path.join(out,f+'.mp3');if(fs.existsSync(fp)){console.log('skip',f);continue}
 const r=await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',{method:'POST',headers:{'xi-api-key':KEY,'Content-Type':'application/json'},body:JSON.stringify({text:p,duration_seconds:d,prompt_influence:0.5,loop:f==='crowd_loop_1'})});
 if(!r.ok){console.error('FAILED',f,r.status,await r.text());continue}
 fs.writeFileSync(fp,Buffer.from(await r.arrayBuffer()));console.log('saved',f)}})();
