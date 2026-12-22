/* =====================================================================
   dunk_animation.js  -  "RIM-HOIST WINDMILL JAM"
   ---------------------------------------------------------------------
   One fist grabs the front of the rim and HAULS HIM UP above the hoop
   while the other hand swings the ball in a full windmill, cocks it
   behind his head in a slow-motion hang-time beat, then hammers it
   down through the net. He swings off the rim, lets go, and lands.

   THE SEQUENCE
     1. FLY      launch toward the rim. The ball starts its windmill
                 (down, back) and the free fist reaches for the rim.
     2. CATCH    the fist clamps the front lip. The rim sags, the body
                 jerks (squash), the hoop rings.
     3. HOIST    he kips: torso arches back, feet kick forward, and he is
                 pulled up until his shoulders are above the rim.
     4. COCK     slow-motion apex. Ball up behind the head, back arched.
     5. SLAM     the ball whips over the top and is hammered through the
                 rim: hit-stop, screen shake, flash, sparks, rim bend.
     6. HANG     he dangles from one hand and swings like a pendulum.
     7. DROP     lets go, falls, lands with a squash and a dust ring.

   HOW IT WORKS
   Everything before the release is driven by keyframe tracks (see
   startDunk). Between keys the values are interpolated with Hermite
   splines, so motion is smooth. Head and legs use the SAME tracks as the
   torso but delayed by a few milliseconds: that lag gives the natural
   "follow-through" feel. The ball travels on a spiral around the
   shoulder, solved so that it reaches the rim centre exactly on impact.

   Coordinates are "rig px": the idle sprite's top-left is (0,0), the body
   centre is x = AX (92.84), +x = forward (right), +y = down.

   GLOBALS THIS FILE EXPECTS FROM THE HOST (unchanged from before):
     ctx, GROUND, AX, BR, RX, RIMY, BALLIMG, fxs[]
     x, hy        player world x / height above the floor (written here)
     rg           loaded images {head, torso, shoes, hS, hB, hF, jsh}
     RIG, RG2     sprite data
   EFFECTS: this file is MOVEMENT-ONLY by default (DUNK.fx = false). All the
   flashes / trails / sparks code is still here behind that switch.

   HOOKS (optional, host-defined):
     onDunkImpact(wx, wy)   ball hits the rim: spawn the ball / nudge net
     onDunkEnd()            he has landed and recovered: give control back
   HOST MUST CALL each frame:  stepDunk(dt), then drawDunk() when drawing
   the player, and apply: rimOff -> hoop Y, shk -> camera, hitstop -> dt.
   ===================================================================== */

let dunk = null;
let hitstop = 0;   // seconds of freeze-frame left (host: dt *= 0.05 while > 0)
let shk = 0;       // screen-shake strength in px (host decays + offsets camera)
let dnkT = 0;      // seconds left to show the big text
let rimOff = 0, rimVel = 0, rimEq = 0;   // rim bend spring (host adds rimOff to hoop y)

const IDLE_CONTACT = 302.5;   // sole line of the idle sprite

/* ---------------- TWEAK ME ---------------- */
const DUNK = {
  // --- positions (px) ---
  standX:   140,   // body centre, px LEFT of the rim centre while on the rim
  lipX:      66,   // front lip of the rim, px left of the rim centre (where the fist grabs)
  armDrop:   74,   // how far BELOW the rim his shoulder is when the arm is stretched
  topRise:   24,   // how far ABOVE the rim his shoulder is at the top of the pull
  // --- timing (seconds) ---
  fly:      0.24,  // launch -> fist catches the rim (+ a bit for distance)
  hoist:    0.16,  // catch -> pulled up above the rim
  cock:     0.05,  // hang-time beat at the top (ball cocked behind the head)
  slam:     0.07,  // the downstroke (this is the fast part)
  hang:     0.36,  // dangling from the rim after the slam
  landRecover: 0.10, // crouch-and-recover after touchdown before control returns
  gravity:  3300,  // fall speed after letting go
  slowmo:   1,     // game speed during the hang-time beat (1 = no slow-motion)
  // --- style ---
  thud:     0.25,  // 0..1 strength of the impact / landing squash (1 = original)
  fx:       false, // ALL extra visuals: flash, speed lines, vignette, glow/fire trail, afterimages, sparks, rings, sweat, dust
  shake:    false,  // screen shake on catch / slam / landing (host applies it)
  text:     'RIM-HOIST JAM!'
};

function canDunk() { return (face === 1 || x > RX - 150) && hy >= 170 && x > RX - 460 && x < WORLD; }  // game's trigger rule

/* ======================= small helpers (all prefixed dk) ======================= */
const dkClamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dkLerp = (a, b, t) => a + (b - a) * t;
const dkSmooth = (a, b, v) => { const t = dkClamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dkRnd = (a, b) => a + Math.random() * (b - a);
const dkShake = v => { if (DUNK.shake) shk = Math.max(shk, v); };

/* Keyframe track. keys: [time, value, slope?, ease?]
   slope  : optional velocity at the key (units/sec). Omitted = smooth automatic.
   ease   : 'in'  -> the segment ENDING at this key accelerates (power curve)
            'out' -> the segment ENDING at this key decelerates            */
function dkTrack(keys) {
  const n = keys.length, K = keys.map(k => ({ t: k[0], v: k[1], m: k[2], e: k[3] }));
  for (let i = 0; i < n; i++) if (K[i].m == null) {
    K[i].m = i === 0 ? (K[1].v - K[0].v) / (K[1].t - K[0].t)
           : i === n - 1 ? (K[n - 1].v - K[n - 2].v) / (K[n - 1].t - K[n - 2].t)
           : (K[i + 1].v - K[i - 1].v) / (K[i + 1].t - K[i - 1].t);
  }
  return function (t) {
    if (t <= K[0].t) return K[0].v;
    if (t >= K[n - 1].t) return K[n - 1].v;
    let i = 0; while (i < n - 2 && t >= K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], h = b.t - a.t, u = (t - a.t) / h;
    if (b.e === 'in')  return a.v + (b.v - a.v) * Math.pow(u, 2.4);
    if (b.e === 'out') return a.v + (b.v - a.v) * (1 - Math.pow(1 - u, 2.2));
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a.v + (u3 - 2 * u2 + u) * h * a.m + (-2 * u3 + 3 * u2) * b.v + (u3 - u2) * h * b.m;
  };
}

/* near shoulder in rig px; it moves when the torso leans about the hip */
const DK_HIP = { x: 92, y: 246 }, DK_SH = { x: 96, y: 186 };
function dkShoulder(lean) {
  const c = Math.cos(lean), s = Math.sin(lean), dx = DK_SH.x - DK_HIP.x, dy = DK_SH.y - DK_HIP.y;
  return { x: DK_HIP.x + dx * c - dy * s, y: DK_HIP.y + dx * s + dy * c };
}
const dkHyFor = (shoulderWorldY, lift, lean) => GROUND - IDLE_CONTACT + lift + dkShoulder(lean).y - shoulderWorldY;

/* ======================= build the dunk (all keyframes live here) ======================= */
/* o = {x, hy, lift, ballX, ballY}: where the dunk starts and where the ball is in his hands (rig px) */
function startDunk(o) {STATS[CLN.on?'c':'p'].fga++;
  o = o || {};
  x  = o.x  != null ? o.x  : RX - 430;
  hy = o.hy != null ? o.hy : 260;
  const L0 = o.lift != null ? o.lift : -40;
  const b0x = o.ballX != null ? o.ballX : 150, b0y = (o.ballY != null ? o.ballY : -30) - L0;

  const xG = RX - DUNK.standX;
  const tG = DUNK.fly + Math.min(0.08, Math.abs(xG - x) / 4500);   // fist catches the rim
  const tT = tG + DUNK.hoist;                                       // top of the pull
  const tC = tT + DUNK.cock;                                        // end of the cock beat
  const tS = tC + DUNK.slam;                                        // IMPACT
  const tR = tS + DUNK.hang;                                        // let go
  const hq = DUNK.hang / 0.54;                                      // scales the post-impact key times
  const LIP = { x: RX - DUNK.lipX, y: RIMY - 7 };                   // where the grip hand sits (world)

  const hyG = dkHyFor(LIP.y + DUNK.armDrop, -40, -0.30);            // arm stretched under the rim
  const hyT = dkHyFor(LIP.y - DUNK.topRise, -40, -0.18);            // shoulders above the rim

  /* --- root path of the body (world x, height above floor) --- */
  const tx = dkTrack([[0, x], [tG, xG, 90], [tT, xG + 18, 0], [tS, xG + 28, 0], [tS + 0.22 * hq, xG + 14, 0], [tR, xG + 14]]);
  const thy = dkTrack([
    [0, hy, 820], [tG, hyG, 600], [tT, hyT, 0], [tC, hyT + 6, 0],
    [tS, hyT + 12, 90],                              // the slam pushes him up a hair...
    [tS + 0.20 * hq, hyG - 16, 0],                        // ...then he drops and the arm stretches...
    [tS + 0.34 * hq, hyG + 7, 0], [tS + 0.52 * hq, hyG - 3, 0], [tR, hyG, 0]]);   // ...and bounces

  /* --- torso lean / legs / squash & stretch (rad; + = forward; legs: + = feet back) --- */
  const lean = dkTrack([
    [0, 0], [0.30 * tG, 0.20], [0.62 * tG, -0.12], [tG, -0.30],
    [tG + 0.45 * DUNK.hoist, -0.54],                  // kip: hanging under the fist, chest back
    [tT, -0.18], [tC, -0.48, 0],                      // arch back, loading the slam
    [tS, 0.44, null, 'in'],                           // whip forward
    [tS + 0.10 * hq, 0.56], [tS + 0.30 * hq, 0.10], [tR, -0.10]]);
  const legs = dkTrack([
    [0, 0.10], [0.30 * tG, 0.45], [tG, 0.30],
    [tG + 0.45 * DUNK.hoist, -0.72],                  // feet kick forward on the pull
    [tT, -0.15], [tC, 0.62, 0],                       // swing back with the arch
    [tS, -0.10], [tS + 0.14 * hq, -0.55], [tS + 0.36 * hq, 0.12], [tR, 0.20]]);
  const sy = dkTrack([                                // vertical squash/stretch (1 = normal)
    [0, 1.0], [0.30 * tG, 1.07], [tG - 0.02, 1.08], [tG + 0.05, 1 - 0.08 * DUNK.thud],
    [tG + 0.6 * DUNK.hoist, 1.07], [tT, 1.02], [tC, 1.05], [tS - 0.015, 1.07],
    [tS, 1 - 0.12 * DUNK.thud], [tS + 0.08 * hq, 1.06], [tS + 0.25 * hq, 0.99], [tR, 1.04]]);

  /* --- the ball: a spiral around the shoulder, solved so it lands exactly in the rim --- */
  const shS = dkShoulder(lean(tS));
  const oxS = tx(tS) - AX, oyS = GROUND - IDLE_CONTACT - thy(tS) + (-40);
  const relS = { x: RX + (dunkFailAim ? dunkFailAim.x : 0) - oxS - shS.x, y: RIMY + (dunkFailAim ? dunkFailAim.y : 0) - oyS - shS.y };   // a failing dunk brings the ball to the rim/board instead of the hole
  const RS = Math.hypot(relS.x, relS.y);
  const phiS = Math.atan2(relS.y, relS.x) + 2 * Math.PI;           // end angle (just past the front)
  const sh0 = dkShoulder(0), rel0 = { x: b0x - sh0.x, y: b0y - sh0.y };
  const R0 = Math.hypot(rel0.x, rel0.y);
  let phi0 = Math.atan2(rel0.y, rel0.x);
  while (phiS - phi0 > 2.6 * Math.PI) phi0 += 2 * Math.PI;
  while (phiS - phi0 < 1.0 * Math.PI) phi0 -= 2 * Math.PI;
  const prog = dkTrack([                                            // fraction of the windmill done
    [0, 0], [0.30 * tG, 0.26], [0.62 * tG, 0.44], [tG, 0.60],
    [tT - 0.04, 0.74], [tC, 0.775, 0.10], [tS, 1, null, 'in']]);
  const Rt = dkTrack([                                              // distance from the shoulder
    [0, R0], [0.30 * tG, 128], [0.62 * tG, 138], [tG, 148],
    [tT - 0.04, 178], [tC, 208, 0], [tS, RS, null, 'in']]);
  const dl = dkTrack([[0, 0], [tT, 0.10], [tC, 0.35], [tS - 0.02, 1.2], [tS, 1.35]]);   // hand wraps round the ball

  /* where the free (guide) hand starts: cupping the ball */
  const oxA = x - AX, oyA = GROUND - IDLE_CONTACT - hy + L0;
  const Wstart = { x: oxA + b0x - 26, y: oyA + b0y + 18 };

  dunk = {
    t: 0, phase: 'track', L0, xG, hyG, hyT, LIP, tG, tT, tC, tS, tR,
    tx, thy, lean, legs, sy, prog, Rt, dl, phi0, phiS, Wstart,
    rel: false, grabbed: false, vy: 0, h: 0, land: 0,
    P: [], flash: 0, lines: 0, vig: 0, rate: 1, shake: 0, ring: 0, gripRig: { x: 0, y: 0 }, thR: 0, leanR: 0, relHand: { x: 0, y: 0 }
  };
}

/* game speed while he hangs at the top: dips for the cock beat, then whips back up for the slam */
function dkRate(D, T) {
  const slow = 1 - (1 - DUNK.slowmo) * dkSmooth(D.tT - 0.10, D.tT + 0.03, T) * (1 - dkSmooth(D.tC - 0.03, D.tC + 0.02, T));
  return slow * (1 + 0.25 * dkSmooth(D.tC + 0.01, D.tC + 0.05, T) * (1 - dkSmooth(D.tS - 0.005, D.tS + 0.001, T)));
}

/* ======================= particles ======================= */
function dkSpark(D, px, py, n, speed, o) {
  o = o || {};
  for (let i = 0; i < n; i++) {
    const a = o.a != null ? o.a + dkRnd(-(o.spread || 3.1), (o.spread || 3.1)) : dkRnd(0, 6.283), v = dkRnd(0.35, 1) * speed;
    D.P.push({ k: 'spark', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g != null ? o.g : 1400, t: 0, max: dkRnd(0.25, 0.6) * (o.life || 1),
               w: dkRnd(2, 4.5), back: !!o.back, c: o.c || (Math.random() < 0.5 ? '255,236,170' : '255,255,255') });
  }
}
function dkRing(D, px, py, r0, r1, max, flat, col, lw, back) { D.P.push({ k: 'ring', x: px, y: py, r0, r1, t: 0, max, flat, c: col || '255,245,210', lw: lw || 6, back: !!back }); }
function dkLine(D, px, py, len, max) { D.P.push({ k: 'line', x: px, y: py, len, t: 0, max, w: dkRnd(1.5, 4) }); }

/* ======================= per-frame update ======================= */
/* moves the player (x, hy), spawns effects, fires the impact */
function stepDunk(dt) {
  const D = dunk, rdt = dt;

  /* flash / vignette / particles run on real (un-warped) time */
  const real = hitstop > 0 ? dt * 20 : dt;                    // hit-stop slows dt; screen effects should not freeze
  D.flash = Math.max(0, D.flash - real * 7);
  D.lines = Math.max(0, D.lines - real);
  for (let i = D.P.length - 1; i >= 0; i--) {
    const p = D.P[i]; p.t += rdt;
    if (p.k === 'spark') { p.vy += p.g * rdt; p.x += p.vx * rdt; p.y += p.vy * rdt; }
    if (p.t >= p.max) D.P.splice(i, 1);
  }

  if (D.phase === 'track') {
    D.rate = dkRate(D, D.t);
    if (DUNK.fx) D.vig += (1 - D.rate - D.vig) * Math.min(1, rdt * 10);
    D.t += dt * D.rate;
    if (!D.rel && D.t >= D.tS) D.t = D.tS;           // land exactly on the impact frame
    const t = D.t;

    /* body path */
    x = D.tx(t);
    hy = D.thy(t) - (t > D.tS ? 0.85 * rimOff : 0);

    /* 1) FLY: speed lines trailing behind the rising body */
    if (DUNK.fx && t < D.tG + 0.05 && Math.random() < dt * 90) {
      dkLine(D, x + dkRnd(-80, 80), GROUND - hy + dkRnd(-60, 160), dkRnd(70, 190), dkRnd(0.16, 0.3));
      if (Math.random() < 0.4) fxs.push({ k: 0, x: x - 40, off: 40, y: GROUND - hy - 60 - Math.random() * 280, len: 90 + Math.random() * 90,
        w: 4 + Math.random() * 5, t: 0, max: 0.2 + Math.random() * 0.1, f: 1, fr: 2 + Math.random() * 2, ph: Math.random() * 6.28, amp: 0, tint: Math.random() < 0.4 });
    }
    /* windmill whoosh: a swirl when the ball swings behind him */
    if (DUNK.fx && !D.whoosh && t > 0.55 * D.tG) { D.whoosh = true;
      fxs.push({ k: 2, x: x - 20, y: GROUND - hy - 150, R: 120, dir: 1, f: 1, t: 0, max: 0.32 }); }

    /* 2) CATCH: the fist clamps the lip */
    if (!D.grabbed && t >= D.tG) {
      D.grabbed = true; rimEq = 8; rimVel += 300; dkShake(6); 
      const gx = D.LIP.x, gy = D.LIP.y + rimOff;
      if (DUNK.fx) {
      dkRing(D, gx, gy, 6, 64, 0.30, 0.55, '255,255,255', 5, true);
      dkSpark(D, gx, gy - 6, 12, 520, { a: -1.57, spread: 1.6, g: 900, life: 0.8, back: true });
      fxs.push({ k: 3, x: gx - 6, y: gy + 18, t: 0, max: 0.28, f: 1 });
      }
    }
    /* 3) HOIST: straining rumble, rim creaks, sweat flies */
    if (t > D.tG && t < D.tS - 0.02) {
      dkShake(t < D.tC ? 2.4 : 1.2);
      rimEq = 8 + 3 * dkSmooth(D.tG, D.tT, t);
      if (DUNK.fx && Math.random() < dt * 22) dkSpark(D, D.LIP.x + dkRnd(-6, 6), D.LIP.y + rimOff + 4, 1, 120, { a: 1.57, spread: 1.0, g: 500, life: 0.7, c: '255,255,255', back: true });
      if (DUNK.fx && Math.random() < dt * 26) {
        const hx = x - 4, hyw = GROUND - hy - 170;
        D.P.push({ k: 'dot', x: hx + dkRnd(-40, 40), y: hyw + dkRnd(-50, 10), vx: dkRnd(-260, -40), vy: dkRnd(-300, -80), g: 1100, t: 0, max: dkRnd(0.35, 0.6), r: dkRnd(2.5, 4.5) });
      }
    }

    /* 5) SLAM: IMPACT */
    if (!D.rel && D.t >= D.tS - 1e-6) {
      D.rel = true; dkShake(17); dnkT = 1.0; rimVel = 600;
      if (DUNK.fx) {
      D.flash = 1; D.lines = 0.28;
      fxs.push({ k: 4, x: RX, y: RIMY + 6, t: 0, max: 0.4, f: 1 });
      fxs.push({ k: 3, x: RX - 20, y: RIMY + 40, t: 0, max: 0.3, f: 1 });
      fxs.push({ k: 3, x: RX + 20, y: RIMY + 40, t: 0, max: 0.3, f: -1 });
      dkRing(D, RX, RIMY, 20, 190, 0.34, 0.28, '255,236,170', 9);
      dkRing(D, RX, RIMY, 10, 120, 0.26, 0.28, '255,255,255', 5);
      dkSpark(D, RX, RIMY, 36, 1100, { a: 1.57, spread: 3.14, g: 1500, life: 1.0 });
      }
      if (typeof onDunkImpact === 'function') onDunkImpact(RX, RIMY);
    }
    /* 6) HANG: after the impact the rim stays loaded with his weight */
    if (D.rel && t > D.tS + 0.12) rimEq = 9;

    /* 7) LET GO: switch to physics */
    if (D.rel && D.t >= D.tR) {
      const P = dkPoseTrack(D, D.tR);
      D.phase = 'fall'; D.h = hy; D.vy = 40;
      D.thR = P.th; D.gripRig = { x: P.px, y: P.py }; D.leanR = P.lean; D.relHand = { x: D.LIP.x - P.ox, y: D.LIP.y + rimOff - P.oy };
      rimEq = 0; rimVel = -380; dkShake(3);
      if (DUNK.fx) dkSpark(D, D.LIP.x, D.LIP.y + rimOff, 8, 300, { a: -1.57, spread: 1.2, g: 700, life: 0.7, back: true });
    }
  } else if (D.phase === 'fall') {
    D.t += dt;
    D.vy += DUNK.gravity * dt; D.h -= D.vy * dt; hy = D.h; x -= 110 * dt;
    if (DUNK.fx && Math.random() < dt * 40 && D.vy > 400) dkLine(D, x + dkRnd(-45, 45), GROUND - hy - dkRnd(60, 260), dkRnd(50, 120), dkRnd(0.12, 0.22));
    if (D.h <= 0) {                                       // TOUCHDOWN
      hy = 0; D.h = 0; D.phase = 'land'; D.land = 0; rimEq = 0;
      dkShake(8);
      if (DUNK.fx) for (let q = 0; q < 8; q++) fxs.push({ k: 1, x: x + (q - 4) * 12, y: GROUND + 2, r: 6 + Math.random() * 6, t: 0, max: 0.5, f: q < 4 ? -1 : 1, vy: 8 + Math.random() * 14 });
      if (DUNK.fx) dkRing(D, x, GROUND + 4, 10, 120, 0.32, 0.16, '255,255,255', 5);
    }
  } else {                                                // 'land': crouch and recover
    D.t += dt; D.land += dt; hy = 0;
    if (D.land >= DUNK.landRecover) {
      dunk = null; rimEq = 0;
      if (typeof onDunkEnd === 'function') onDunkEnd();
    }
  }
}

/* ======================= poses (pure functions of time) ======================= */
/* P = {ox,oy (rig origin, world), lean,tilt,legs, sx,sy,spy, th,px,py (pendulum), shoe (0 air..1 ground),
        ball:{x,y,rot}|null, ha:{...}, hb:{...} hands: {x,y,r,sx,sy,im,w}} */
const DK_C0 = 0.45;    // the hand sprite's cupped side faces about 26deg below horizontal

function dkPoseTrack(D, T) {
  const P = {}, lift = D.L0 + (-40 - D.L0) * dkSmooth(0, 0.14, T);
  const rx = D.tx(T);
  let ry = D.thy(T); if (T > D.tS) ry -= 0.85 * rimOff;
  P.ox = rx - AX; P.oy = GROUND - IDLE_CONTACT - ry + lift;
  P.lean = D.lean(T); P.legs = D.legs(T - 0.04);
  P.tilt = -0.5 * D.lean(T - 0.07) + 0.12 * dkSmooth(D.tS - 0.02, D.tS + 0.08, T);
  P.sy = D.sy(T); P.sx = 1 + (1 - P.sy) * 0.6; P.spy = DK_HIP.y; P.shoe = 0;
  const gx = D.LIP.x - P.ox, gy = D.LIP.y + rimOff - P.oy;               // grip hand, rig space
  P.px = gx; P.py = gy; P.th = 0;
  if (T > D.tS + 0.04) {                                                  // pendulum swing about the fist
    const s = T - D.tS - 0.04;
    P.th = dkSmooth(0, 0.10, s) * (-0.34 * Math.exp(-2.1 * s) * Math.sin(7.4 * s)) + 0.14 * (1 - Math.exp(-3 * s)) * dkSmooth(0, 0.3, s);
  }
  const sh = dkShoulder(P.lean);

  /* ball (windmill spiral) + shooting hand */
  const phi = D.phi0 + (D.phiS - D.phi0) * D.prog(Math.min(T, D.tS)), R = D.Rt(Math.min(T, D.tS));
  const bx = sh.x + R * Math.cos(phi), by = sh.y + R * Math.sin(phi);
  const al = phi + Math.PI + D.dl(Math.min(T, D.tS));
  let hxp = bx + 33 * Math.cos(al), hyp = by + 33 * Math.sin(al), hr = al + Math.PI - DK_C0;
  P.ball = (T <= D.tS && !D.rel) ? { x: bx, y: by, rot: (phi - D.phiS) * 0.9 } : null;   // after impact the host owns the ball
  if (T > D.tS) {                                                          // follow-through, then relax
    const s = T - D.tS, f = 1 - Math.exp(-s / 0.045);
    const P0 = dkPoseTrack(D, D.tS), w0x = P0.ox + P0.hb.x, w0y = P0.oy + P0.hb.y;   // hand position at the moment of impact
    const wx = w0x - P.ox, wy = w0y + 30 * f - P.oy;                         // pushes on down through the hoop...
    const rest = { x: 152 + 8 * P.th, y: 214 };                             // ...then dangles at his side
    const b = dkSmooth(0.10, 0.34, s);
    hxp = dkLerp(wx, rest.x, b); hyp = dkLerp(wy, rest.y, b); hr = dkLerp(1.1, 0.35, b);
  }
  P.hb = { x: hxp, y: hyp, r: hr, sx: 1, sy: 1, w: RIG.hS };

  /* guide (rim) hand */
  let gxp, gyp, gr = 0.2, gsx = 1, gsy = 1;
  if (T < D.tG) {
    const u = dkClamp(T / D.tG, 0, 1), e = u * u * (3 - 2 * u), e2 = e * e;
    const wx = dkLerp(D.Wstart.x, D.LIP.x, e2 * 0.7 + e * 0.3), wy = dkLerp(D.Wstart.y, D.LIP.y + rimOff, e2 * 0.7 + e * 0.3) - 70 * Math.sin(Math.PI * e) * (1 - e);
    gxp = wx - P.ox; gyp = wy - P.oy; gr = dkLerp(1.35, -0.1, dkSmooth(0, 0.8, u));
  } else {
    const s = T - D.tG, tremble = 0;
    gxp = gx + tremble * 0.5; gyp = gy + tremble; gr = 0.22;
    const pop = Math.exp(-s / 0.07); gsx = 1 + 0.38 * pop; gsy = 1 - 0.28 * pop;            // squeeze on the catch
  }
  P.ha = { x: gxp, y: gyp, r: gr, sx: gsx, sy: gsy, w: RIG.hS };
  return P;
}

const DK_IDLE_B = { x: 50, y: 218 }, DK_IDLE_F = { x: 140, y: 218 };

function dkPoseAir(D, s) {
  const P = {}, g = 1 - dkSmooth(40, 150, hy);                              // 0 high up .. 1 about to land
  const lift = -40 * (1 - g);                                               // sinks to the idle sole line as he lands
  P.ox = x - AX; P.oy = GROUND - IDLE_CONTACT - hy + lift;
  P.lean = dkLerp(D.leanR, 0.10, dkSmooth(0, 0.22, s)) * (1 - g); P.legs = dkLerp(0.2, 0.10, dkSmooth(0, 0.3, s)) * (1 - g);
  P.tilt = -0.3 * P.lean;
  P.sy = 1 + 0.07 * dkClamp(D.vy / 1500, 0, 1) * (1 - g); P.sx = 1 + (1 - P.sy) * 0.6; P.spy = DK_HIP.y; P.shoe = g;
  P.th = D.thR * Math.exp(-s * 14); P.px = D.gripRig.x; P.py = D.gripRig.y;
  const e = dkSmooth(0, 0.16, s);
  const hA = { x: dkLerp(D.relHand.x, 30, e), y: dkLerp(D.relHand.y, 140, e) };
  const hS = { x: dkLerp(150, 160, e), y: dkLerp(214, 175, e) };
  P.ha = { x: dkLerp(hA.x, DK_IDLE_B.x, g), y: dkLerp(hA.y, DK_IDLE_B.y, g), r: dkLerp(0.3, 0, g), sx: 1, sy: 1, w: RIG.hS, im: g > 0.5 ? 'hB' : 'hS' };
  P.hb = { x: dkLerp(hS.x, DK_IDLE_F.x, g), y: dkLerp(hS.y, DK_IDLE_F.y, g), r: dkLerp(0.6, 0, g), sx: 1, sy: 1, w: RIG.hS, im: g > 0.5 ? 'hF' : 'hS' };
  P.ball = null;
  return P;
}

function dkPoseLand(D, s) {
  const P = {}, sq = Math.exp(-9 * s) * Math.cos(15 * s);                   // damped squash spring
  P.ox = x - AX; P.oy = GROUND - IDLE_CONTACT;
  P.lean = 0.26 * DUNK.thud * Math.exp(-8 * s) * Math.cos(10 * s); P.legs = 0; P.tilt = -0.6 * P.lean + 0.1 * Math.exp(-7 * s);
  P.sy = 1 - 0.24 * DUNK.thud * sq; P.sx = 1 + 0.18 * DUNK.thud * sq; P.spy = 302.5; P.shoe = 1; P.th = 0; P.px = 0; P.py = 0;
  const dip = 12 * DUNK.thud * sq;
  P.ha = { x: DK_IDLE_B.x - 4 * sq, y: DK_IDLE_B.y + dip, r: 0, sx: 1, sy: 1, w: RIG.hB, im: 'hB' };
  P.hb = { x: DK_IDLE_F.x + 4 * sq, y: DK_IDLE_F.y + dip, r: 0, sx: 1, sy: 1, w: RIG.hF, im: 'hF' };
  P.ball = null;
  return P;
}

/* ======================= drawing ======================= */
function dkHand(h, al) {
  const im = h.im === 'hB' ? rg.hB : h.im === 'hF' ? rg.hF : rg.hS, w = h.im === 'hB' ? RIG.hB : h.im === 'hF' ? RIG.hF : RIG.hS;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(h.x, h.y); ctx.rotate(h.r); ctx.scale(h.sx, h.sy);
  ctx.drawImage(im, -w[1] / 2, -w[2] / 2); ctx.restore();
}
function dkBall(b, al) {
  if (!(BALLIMG.complete && BALLIMG.naturalWidth)) return;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(b.x, b.y); ctx.rotate(b.rot);
  ctx.drawImage(BALLIMG, -BR, -BR, BR * 2, BR * 2); ctx.restore();
}
function dkDrawRig(P, al, noHandsBall) {
  const T = RIG.torso, H = RIG.head;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(P.ox, P.oy);
  if (P.th) { ctx.translate(P.px, P.py); ctx.rotate(P.th); ctx.translate(-P.px, -P.py); }
  ctx.save(); ctx.translate(92, P.spy); ctx.scale(P.sx, P.sy); ctx.translate(-92, -P.spy);
  if (P.shoe < 0.7) { ctx.save(); ctx.globalAlpha = al; ctx.translate(92, 250); ctx.rotate(P.legs); ctx.drawImage(rg.jsh, RG2.sh[1] - 92, RG2.sh[2] - 250); ctx.restore(); }
  if (P.shoe >= 0.7) { ctx.drawImage(rg.shoes, RIG.shoes[1], RIG.shoes[2]); }
  ctx.save(); ctx.translate(92, 246); ctx.rotate(P.lean); ctx.translate(-92, -246); ctx.drawImage(rg.torso, T[1], T[2]);
  ctx.save(); ctx.translate(H[1] + 74, H[2] + 157); ctx.rotate(P.tilt); ctx.drawImage(rg.head, -74, -157); ctx.restore(); ctx.restore();
  ctx.restore();
  if (!noHandsBall) {
    dkHand(P.ha, al);
    if (P.ball) dkBall(P.ball, al);
    dkHand(P.hb, al);
  }
  ctx.restore();
}

/* ball world position at animation time T (for trails) */
function dkBallWorld(D, T) { const P = dkPoseTrack(D, T); return P.ball ? { x: P.ox + P.ball.x, y: P.oy + P.ball.y } : null; }

function dkDrawTrails(D) {
  if (D.phase !== 'track' || D.rel) return;
  const T = D.t, hot = dkSmooth(D.tC - 0.02, D.tS - 0.02, T);               // 0 = white windmill streak .. 1 = fire
  const pts = [];
  for (let i = 0; i < 16; i++) { const p = dkBallWorld(D, Math.max(0, T - i * (0.010 + 0.006 * hot))); if (p) pts.push(p); }
  if (pts.length < 2) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
  for (let i = pts.length - 1; i > 0; i--) {
    const k = 1 - i / pts.length, w = 3 + k * (BR * 0.95 + 8 * hot);
    ctx.strokeStyle = hot > 0.05 ? `rgba(255,${Math.round(90 + 90 * k)},${Math.round(20 * k)},${0.38 * k * (0.4 + hot)})` : `rgba(210,235,255,${0.30 * k})`;
    ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i - 1].x, pts[i - 1].y); ctx.stroke();
  }
  if (hot > 0) {                                                             // glow round the ball
    const b = pts[0], g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, 80 + 40 * hot);
    g.addColorStop(0, `rgba(255,170,70,${0.35 * hot})`); g.addColorStop(1, 'rgba(255,110,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, 120, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function dkDrawParticles(D, back) {
  ctx.save(); ctx.lineCap = 'round';
  for (const p of D.P) {
    if (!!p.back !== !!back) continue;               // 'back' particles are drawn BEHIND the character
    const u = p.t / p.max;
    if (p.k === 'spark') { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${p.c},${1 - u})`; ctx.lineWidth = p.w * (1 - u * 0.7);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke(); }
    else if (p.k === 'dot') { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(215,240,255,${0.9 * (1 - u)})`;
      ctx.beginPath(); ctx.arc(p.x + p.vx * p.t, p.y + p.vy * p.t + 0.5 * p.g * p.t * p.t, p.r * (1 - 0.4 * u), 0, 7); ctx.fill(); }
    else if (p.k === 'ring') { const r = dkLerp(p.r0, p.r1, 1 - Math.pow(1 - u, 3)); ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = `rgba(${p.c},${(1 - u) * 0.55})`; ctx.lineWidth = p.lw * (1 - u) + 0.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * p.flat, 0, 0, 7); ctx.stroke(); }
    else if (p.k === 'line') { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = `rgba(255,255,255,${0.55 * Math.sin(Math.PI * Math.min(1, u * 1.3))})`; ctx.lineWidth = p.w;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + p.len * (0.4 + 0.6 * u)); ctx.stroke(); }
  }
  ctx.restore();
}

/* full-screen layers: impact flash, speed lines, slow-motion vignette (drawn in screen space) */
function dkDrawOverlay(D) {
  const m = ctx.getTransform(), W = ctx.canvas.width, Hh = ctx.canvas.height;
  const sx = m.a * RX + m.c * RIMY + m.e, sy = m.b * RX + m.d * RIMY + m.f;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (D.vig > 0.02) {
    const g = ctx.createRadialGradient(W / 2, Hh / 2, Hh * 0.30, W / 2, Hh / 2, Hh * 0.85);
    g.addColorStop(0, 'rgba(10,12,40,0)'); g.addColorStop(1, `rgba(10,12,40,${0.55 * D.vig})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
  }
  if (D.lines > 0) {
    const u = 1 - D.lines / 0.28, a = (1 - u) * 0.42, n = 26, s = W / 1400;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    for (let i = 0; i < n; i++) {
      const an = i / n * 6.283 + Math.sin(i * 12.9) * 0.05, r0 = (110 + u * 140 + (i % 3) * 30) * s, r1 = r0 + (200 + (i % 4) * 50) * s, w = (0.022 + (i % 2) * 0.014);
      ctx.beginPath(); ctx.moveTo(sx + Math.cos(an - w) * r0, sy + Math.sin(an - w) * r0); ctx.lineTo(sx + Math.cos(an) * r1, sy + Math.sin(an) * r1);
      ctx.lineTo(sx + Math.cos(an + w) * r0, sy + Math.sin(an + w) * r0); ctx.closePath(); ctx.fill();
    }
  }
  if (D.flash > 0) { ctx.fillStyle = `rgba(255,250,230,${0.30 * D.flash * D.flash})`; ctx.fillRect(0, 0, W, Hh); }
  ctx.restore();
}

/* draws the whole rig (call with the world transform already applied) */
function drawDunk() {
  const D = dunk;
  let P;
  if (D.phase === 'track') P = dkPoseTrack(D, D.t);
  else if (D.phase === 'fall') P = dkPoseAir(D, D.t - D.tR);
  else P = dkPoseLand(D, D.land);

  if (DUNK.fx) dkDrawTrails(D);
  if (DUNK.fx && D.phase === 'track') {                                  // afterimages, strongest while moving fast
    const sp = Math.abs(D.thy(D.t + 0.01) - D.thy(D.t - 0.01)) / 0.02, slamK = dkSmooth(D.tC, D.tS, D.t) * (D.rel ? 0 : 1);
    const k = dkClamp(sp / 700, 0, 1) * (D.t < D.tT ? 1 : 0.3) + slamK;
    if (k > 0.05) for (let g = 3; g >= 1; g--) { const Tg = D.t - 0.028 * g; if (Tg > 0.02) dkDrawRig(dkPoseTrack(D, Tg), 0.20 * k / g, false); }
  }
  if (DUNK.fx) dkDrawParticles(D, true);
  dkDrawRig(P, 1, false);
  if (DUNK.fx) { dkDrawParticles(D, false); dkDrawOverlay(D); }
}

// ---- glue between the game and the dunk animation above ----
function startDunkGame(){dunkFailAim=pickDunkFail();const a=A.jump,i=Math.min(Math.floor(animT/a.ms),47),o=jbOff(i);
 face=1;jball=false;drib=false;jbuf=false;sball=null;vx=0;HR.sbn.out=0;HL.sbn.out=0;
 startDunk({x:x,hy:hy,lift:RG2.JT[i],ballX:o[0]+AX,ballY:o[1]-105.6})}   // start from the exact pose he jumped in
function onDunkImpact(wx,wy){SFX.play('rim_hit',0.9);HR.sbn.out=0;HL.sbn.out=0;
 if(dunkFailAim&&dunk){const D=dunk;D.rel=false;const P=dkPoseTrack(D,D.tS),p1=dkBallWorld(D,D.tS),p0=dkBallWorld(D,D.tS-0.01);D.rel=true; // failed dunk: the ball keeps the exact position and speed it had in his hand, then hits the rim/board
  if(p1&&p0){const k=dkRate(D,D.tS)/0.01;let ux=(p1.x-p0.x)*k,uy=(p1.y-p0.y)*k;const sp=Math.hypot(ux,uy);if(sp>2400){ux*=2400/sp;uy*=2400/sp}
   for(const m of[1,-0.6,1.5,-1.2,0.3,2.5,-2,-3]){if(dunkMisses({x:p1.x,y:p1.y,vx:ux*m,vy:uy})){sball={x:p1.x,y:p1.y,vx:ux*m,vy:uy,rot:P.ball?P.ball.rot:0,w:-8,ph:'air',sq:0,rt:0,age:0,dm:1};dnkT=0;NN().nudge(-1,0.6);return}}}}
 dunkFailAim=null;
 sball={x:RX,y:RIMY,vx:0,vy:1600,rot:0,w:-5,ph:'net',sq:0,rt:0,dsl:1};HR.sbn.out=0;HL.sbn.out=0;NN().nudge(1,1.3)}   // ball goes through the net
function onDunkEnd(){if(state==='jump'){jball=false;jbuf=false;hy=0;setState((keys.l!==keys.r)?'run':'idle');animT=state==='run'?6*A.run.ms:0}}  // landing handled here, in the same frame the dunk ends: otherwise the jump sprite from mid-air is drawn for one frame on the ground (jitter) before the game switches to idle, and a held jump key would bounce him straight into a new jump
