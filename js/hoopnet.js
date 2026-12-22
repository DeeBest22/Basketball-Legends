(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HoopNetLib = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- geometry of the supplied artwork -------------------------------------
  const ART = { w: 1228, h: 1281, cx: 615.5, y0: 445, yb: 1200 };

  // Silhouette half-width of the resting net, measured from the PNG: [y, halfWidth]
  const HW = [[445, 470], [480, 448], [540, 420], [600, 390], [660, 356], [720, 324],
              [780, 312], [840, 298], [900, 283], [960, 270], [1020, 268], [1080, 278],
              [1140, 281], [1200, 268]];

  function restHalfWidth(y) {
    if (y <= HW[0][0]) return HW[0][1];
    for (let i = 1; i < HW.length; i++) {
      if (y <= HW[i][0]) {
        const a = HW[i - 1], b = HW[i], f = (y - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * f;
      }
    }
    return HW[HW.length - 1][1];
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // cubic Hermite through row values, row 0 pinned with zero slope
  function herm(vals, s, M) {
    if (s <= 0) return vals[0];
    if (s >= M) return vals[M];
    const k = Math.floor(s), f = s - k;
    const v0 = vals[k], v1 = vals[k + 1];
    const m0 = k === 0 ? 0 : (vals[k + 1] - vals[k - 1]) * 0.5;
    const m1 = k + 1 === M ? (vals[M] - vals[M - 1]) * 0.5 : (vals[k + 2] - vals[k]) * 0.5;
    // cubic B-spline through the rows: smooth, no overshoot, no S-bends at the rows
    const vm = k === 0 ? 2 * vals[0] - vals[1] : vals[k - 1];
    const v2 = k + 1 === M ? 2 * vals[M] - vals[M - 1] : vals[k + 2];
    const g = 1 - f;
    return (g * g * g * vm + (3 * f * f * f - 6 * f * f + 4) * v0 +
            (-3 * f * f * f + 3 * f * f + 3 * f + 1) * v1 + f * f * f * v2) / 6;
  }

  const DEFAULTS = {
    rows: 9,            // rings below the rim
    stiffness: 1,       // 0.5 = floppy, 1.5 = tight
    damping: 1,         // 0.5 = long wobble, 2 = dead
    margin: 18,         // clearance between ball and strand centre line (px)
    drag: 1.8,          // how strongly a touching ball drags the net along (1/s)
    pocket: 0.45,       // 0 = rings drop evenly, 1 = centre drops, edges stay
    poisson: 0.7,       // how much widening shortens the net (strand length is ~constant)
    idle: 0,            // gentle ambient sway, 0 = off
    ballRadius: 290,    // used by swish()
  };

  class HoopNet {
    constructor(opts) {
      this.p = Object.assign({}, DEFAULTS, opts || {});
      this.time = 0; this.acc = 0; this.contact = 0; this.ghost = null; this.step_h = 1 / 240;
      this.tw = 0; this.vtw = 0;
      this._build();
    }

    /** Real cords: knots joined by fixed-length links, top knots pinned to the rim. */
    _build() {
      const c = ART.cx;
      const N = {
        T0: [-446, 436], T1: [-230, 436], T2: [230, 436], T3: [446, 436],
        n1: [-318, 704], c1: [-40, 720], c2: [40, 720], n2: [318, 704],
        m1: [-156, 860], m2: [156, 860], p1: [-254, 992], p2: [0, 1010], p3: [254, 992],
        q1: [-273, 1136], b1: [-136, 1160], q2: [0, 1184], b2: [136, 1160], q3: [273, 1136],
      };
      const chains = [
        ['T0', 'n1', 'm1', 'p2', 'b2', 'q3'], ['T3', 'n2', 'm2', 'p2', 'b1', 'q1'],
        ['T1', 'n1', 'p1', 'q1'], ['T2', 'n2', 'p3', 'q3'],
        ['T1', 'c1', 'm1', 'p1', 'b1'], ['T2', 'c2', 'm2', 'p3', 'b2'],
        ['c1', 'c2'], ['q1', 'b1', 'q2', 'b2', 'q3'],
      ];
      const X = [], Y = [], pin = [], idx = {}, A = [], B = [], seg = {};
      const add = (x, y, pn) => { X.push(x); Y.push(y); pin.push(pn); return X.length - 1; };
      for (const k in N) idx[k] = add(c + N[k][0], N[k][1], k[0] === 'T' ? 1 : 0);
      this.chains = chains.map((chn) => {
        const list = [idx[chn[0]]];
        for (let i = 0; i + 1 < chn.length; i++) {
          const a = idx[chn[i]], b = idx[chn[i + 1]], key = Math.min(a, b) + ',' + Math.max(a, b);
          if (!seg[key]) {                       // each cord segment is built once, even if two chains share it
            const dx = X[b] - X[a], dy = Y[b] - Y[a], n = Math.max(1, Math.round(Math.hypot(dx, dy) / 75));
            const ids = [a];
            for (let q = 1; q <= n; q++) { ids.push(q === n ? b : add(X[a] + dx * q / n, Y[a] + dy * q / n, 0)); A.push(ids[q - 1]); B.push(ids[q]); }
            seg[key] = { a: a, ids: ids };
          }
          const sg = seg[key], ids = sg.a === a ? sg.ids : sg.ids.slice().reverse();
          for (let q = 1; q < ids.length; q++) list.push(ids[q]);
        }
        return list;
      });
      const A2 = [], B2 = [];                     // cords resist folding sharply: knots two apart keep a minimum gap
      for (const ch of this.chains) for (let q = 0; q + 2 < ch.length; q++) { A2.push(ch[q]); B2.push(ch[q + 2]); }
      this.A2 = Int16Array.from(A2); this.B2 = Int16Array.from(B2);
      this.L2 = Float64Array.from(A2.map((a, i) => 0.82 * Math.hypot(X[a] - X[B2[i]], Y[a] - Y[B2[i]])));
      const F = (a) => Float64Array.from(a);
      this.n = X.length; this.x = F(X); this.y = F(Y); this.qx = F(X); this.qy = F(Y);
      this.hx = F(X); this.hy = F(Y); this.fx = new Float64Array(this.n);   // hanging shape, static balance
      this.pin = Uint8Array.from(pin); this.A = Int16Array.from(A); this.B = Int16Array.from(B);
      this.L = F(A.map((a, i) => Math.hypot(X[a] - X[B[i]], Y[a] - Y[B[i]])));
      this.u = F(Y.map((v) => clamp((v - 436) / 774, 0, 1)));
      this.side = Int8Array.from(X.map((v) => (v >= c ? 1 : -1)));
    }

    /** Let the net hang once so its resting shape is exactly the artwork (learns the static balance). */
    _settle() {
      for (let r = 0; r < 5; r++) {
        for (let i = 0; i < 360; i++) this._step(1 / 240, null, true);
        for (let i = 0; i < this.n; i++) this.fx[i] += 77 * (this.x[i] - this.hx[i]);
      }
      this.reset();
    }

    reset() {
      this.x.set(this.hx); this.y.set(this.hy); this.qx.set(this.hx); this.qy.set(this.hy);
      this.tw = this.vtw = 0; this.ghost = null;
    }

    swish(strength, offsetX) {
      const r = this.p.ballRadius, s = strength == null ? 1 : strength;
      this.ghost = { x: ART.cx + (offsetX || 0), y: ART.y0 - r - 40, vx: 0, vy: 2600 * s,
                     r: r * (0.85 + 0.15 * s), ghost: true, clean: true };
    }

    update(dt, ball) {
      this.acc += Math.min(dt, 0.05);
      const h = this.step_h; this.contact = 0;
      while (this.acc >= h) { this.acc -= h; this._step(h, ball); }
      return this.contact;
    }

    _step(h, ball, settling) {
      const p = this.p, n = this.n, x = this.x, y = this.y, qx = this.qx, qy = this.qy, K = p.stiffness, D = p.damping;
      const drag = Math.exp(-(settling ? 30 : 5 * D) * h), dragY = Math.exp(-11 * D * h), kx = Math.pow(2 * Math.PI * 1.8 * K, 2), ky = Math.pow(2 * Math.PI * 2.1 * K, 2);
      this.time += h;
      const wT = 2 * Math.PI * 2.2 * K;                         // twist of the cords: swings, then untwists
      this.vtw += (-wT * wT * this.tw - 2 * 0.12 * D * wT * this.vtw) * h;
      this.tw = clamp(this.tw + this.vtw * h, -1.1, 1.1);
      for (let i = 0; i < n; i++) {                              // gravity + verlet
        if (this.pin[i]) continue;
        const u = this.u[i], t = (x[i] - ART.cx) / 450;
        const vx = clamp((x[i] - qx[i]) * drag, -9, 9), vy = clamp((y[i] - qy[i]) * dragY, -9, 9);   // speed limit keeps cords from whipping into knots
        qx[i] = x[i]; qy[i] = y[i];
        // the net hangs from the rim: weight and hoop tension pull every knot back to its hanging spot
        const ax = -kx * (0.7 + p.pocket * 0.8 * u) * (x[i] - this.hx[i]);
        const ay = -ky * (y[i] - this.hy[i]) + (y[i] < this.hy[i] ? 2600 : 0) + this.tw * 20000 * t * u * u;
        x[i] += vx + ax * h * h; y[i] += vy + ay * h * h;
      }
      const balls = [];
      if (ball) balls.push(ball);
      if (this.ghost) { const g = this.ghost; g.y += g.vy * h; if (g.y - g.r > ART.yb + 80) this.ghost = null; else balls.push(g); }
      const A = this.A, B = this.B, L = this.L, pin = this.pin;
      for (let it = 0; it < 8; it++) {                           // cords keep their length (they can go slack, not stretch)
        for (let e = 0; e < A.length; e++) {
          const a = A[e], b = B[e], dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy) || 1e-6;
          const wa = pin[a] ? 0 : 1, wb = pin[b] ? 0 : 1, ws = wa + wb;
          if (!ws) continue;
          const lim = d > 1.05 * L[e] ? 1.05 * L[e] : d < 0.93 * L[e] ? 0.93 * L[e] : 0;   // cords stretch a little, go slack, never fold up
          if (!lim) continue;
          const f = (d - lim) / d * (d > lim && lim > L[e] ? 0.8 : 0.6) / ws, cx = dx * f, cy = dy * f;
          x[a] += cx * wa; y[a] += cy * wa; x[b] -= cx * wb; y[b] -= cy * wb;
        }
        for (let e = 0; e < this.A2.length; e++) {
          const a = this.A2[e], b = this.B2[e], dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy) || 1e-6;
          if (d >= this.L2[e]) continue;
          const wa = pin[a] ? 0 : 1, wb = pin[b] ? 0 : 1, ws = wa + wb; if (!ws) continue;
          const f = (d - this.L2[e]) / d * 0.5 / ws, cx = dx * f, cy = dy * f;
          x[a] += cx * wa; y[a] += cy * wa; x[b] -= cx * wb; y[b] -= cy * wb;
        }
        for (const b of balls) this._collide(b, h, false);
      }
      for (let i = 0; i < n; i++) {                              // never drift far from the hanging shape
        const dx = x[i] - this.hx[i], dy = y[i] - this.hy[i], d = Math.hypot(dx, dy), mx = 70 + 40 * this.u[i];
        if (d > mx) { const f = mx / d; x[i] = this.hx[i] + dx * f; y[i] = this.hy[i] + dy * f; }
      }
      for (const b of balls) {
        this._collide(b, h, true);
        if (!b.out && b.y > ART.yb - 60 && b.y < ART.yb + 200 && (b.vy || 0) > 300) {
          b.out = 1; this.snap(Math.min(1.3, b.vy / 2600) * (b.clean ? 1 : 0.55) * (b.soft ? 0.35 : 1), b.spin || 0);
        }
      }
    }

    /** The ball pushes cords aside (sideways, round its silhouette) and drags them along. */
    _collide(b, h, fin) {
      const x = this.x, y = this.y, qx = this.qx, qy = this.qy, r = b.r * 0.9, m = this.p.margin * 0.5;
      let cnt = 0;
      for (let i = 0; i < this.n; i++) {
        if (this.pin[i]) continue;
        // front/back cords (near the centre line) stay in front of or behind the ball; only the cords at the sides are nudged
        if (Math.abs(this.hx[i] - ART.cx) < 0.6 * restHalfWidth(this.hy[i])) continue;
        const dy = y[i] - b.y; if (dy >= r || dy <= -r) continue;
        const c = Math.sqrt(r * r - dy * dy) + m, dx = x[i] - b.x;
        if (dx >= c || dx <= -c) { if (fin) this.side[i] = dx >= 0 ? 1 : -1; continue; }
        x[i] = clamp(b.x + this.side[i] * c, this.hx[i] - 40, this.hx[i] + 40); cnt++; if (fin) qx[i] = x[i] - (x[i] - qx[i]) * 0.2;
        if (fin) {
          const k = Math.min(1, 3 * h), vy = y[i] - qy[i], vx = x[i] - qx[i];
          qy[i] = y[i] - (vy + ((b.vy || 0) * h - vy) * k); qx[i] = x[i] - (vx + ((b.vx || 0) * h - vx) * k * 0.5);
        }
      }
      if (fin) {
        const w = Math.min(1, cnt / 10); if (w > this.contact) this.contact = w;
        if (w > 0) this.vtw += ((b.spin || 0) * 1.3 - this.vtw) * Math.min(1, 6 * h * w);
      }
    }

    /** Ball leaves the bottom: cords whip upward and flare, then cinch back. s = strength 0..1.3 */
    snap(s, spin) {
      const h = this.step_h;
      for (let i = 0; i < this.n; i++) {
        if (this.pin[i]) continue;
        const u = this.u[i];
        this.qy[i] += 900 * s * u * u * h; this.qx[i] -= (this.x[i] - ART.cx) / 450 * 300 * s * u * h;
      }
      this.vtw -= (spin || 0) * 0.05;
      if (this.onSnap) this.onSnap(s);
    }

    /** Rim hit: shove the upper net sideways (dir = -1/+1). */
    nudge(dir, s) {
      const h = this.step_h;
      for (let i = 0; i < this.n; i++) if (!this.pin[i]) this.qx[i] -= dir * 900 * s * (1 - 0.7 * this.u[i]) * h;
    }

    /** Draw the cords: constant width, smooth curves through the knots. */
    drawRopes(ctx, s, view) {
      const X = this.x, Y = this.y, px = (i) => (X[i] - view.x0) * s, py = (i) => (Y[i] - view.y0) * s;
      ctx.save();
      ctx.strokeStyle = '#f6f8fb'; ctx.lineWidth = 26 * s; ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
      for (const ch of this.chains) {
        ctx.beginPath(); ctx.moveTo(px(ch[0]), py(ch[0]));
        for (let i = 1; i < ch.length - 1; i++) {
          const a = ch[i], b = ch[i + 1];
          ctx.quadraticCurveTo(px(a), py(a), (px(a) + px(b)) / 2, (py(a) + py(b)) / 2);
        }
        ctx.lineTo(px(ch[ch.length - 1]), py(ch[ch.length - 1]));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ---- WebGL renderer: draws the warped net texture --------------------------
  class HoopNetGL {
    constructor(canvas, image, opts) {
      const gl = this.gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
      if (!gl) throw new Error('WebGL not available');
      this.canvas = canvas;
      const vs = 'attribute vec2 a_pos;attribute vec2 a_uv;uniform vec2 u_res;uniform vec2 u_off;uniform float u_scale;varying vec2 v_uv;' +
        'void main(){vec2 p=a_pos*u_scale+u_off;gl_Position=vec4(p.x/u_res.x*2.0-1.0,1.0-p.y/u_res.y*2.0,0.0,1.0);v_uv=a_uv;}';
      const fs = 'precision mediump float;varying vec2 v_uv;uniform sampler2D u_tex;void main(){gl_FragColor=texture2D(u_tex,v_uv);}';
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const prog = this.prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      this.loc = {
        pos: gl.getAttribLocation(prog, 'a_pos'), uv: gl.getAttribLocation(prog, 'a_uv'),
        res: gl.getUniformLocation(prog, 'u_res'), off: gl.getUniformLocation(prog, 'u_off'),
        scale: gl.getUniformLocation(prog, 'u_scale'),
      };
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.posBuf = gl.createBuffer(); this.uvBuf = gl.createBuffer(); this.idxBuf = gl.createBuffer();
      this.ready = false;
    }

    _init(net) {
      const gl = this.gl, mm = net.mesh || net.buildMesh();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuf); gl.bufferData(gl.ARRAY_BUFFER, mm.uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idxBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mm.idx, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf); gl.bufferData(gl.ARRAY_BUFFER, mm.pos.byteLength, gl.DYNAMIC_DRAW);
      this.ready = true;
    }

    /** view = {ox, oy, scale}: canvas px of the art origin and px per art px. */
    render(net, view) {
      const gl = this.gl;
      if (!this.ready) this._init(net);
      const pos = net.fillMesh();
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.prog);
      gl.uniform2f(this.loc.res, this.canvas.width, this.canvas.height);
      gl.uniform2f(this.loc.off, view.ox, view.oy);
      gl.uniform1f(this.loc.scale, view.scale);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.enableVertexAttribArray(this.loc.pos); gl.vertexAttribPointer(this.loc.pos, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuf);
      gl.enableVertexAttribArray(this.loc.uv); gl.vertexAttribPointer(this.loc.uv, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idxBuf);
      gl.drawElements(gl.TRIANGLES, net.mesh.idx.length, gl.UNSIGNED_SHORT, 0);
    }
  }

  return { HoopNet, HoopNetGL, ART, restHalfWidth };
});
