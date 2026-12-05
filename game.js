/* ===========================================================================
 *  NES17 engine prelude — shared by every game at build time.
 *  Vanilla JS, one canvas, no dependencies, no network.
 * ========================================================================= */
var NES = (function () {
  "use strict";

  var cvs = document.getElementById("game");
  var ctx = cvs.getContext("2d", { alpha: false });
  var W = 256, H = 240;
  ctx.imageSmoothingEnabled = false;

  var C = {
    black: "#0b0b10", white: "#f4f4f4", gray: "#8b8b93", dark: "#2a2a33",
    red: "#e04040", green: "#5ac45a", blue: "#4a6ee0", yellow: "#f2d24b",
    cyan: "#59d6d6", magenta: "#d05ad0", orange: "#e08a3c", brown: "#8a5a2b",
    navy: "#1a2340", sky: "#5c94fc", grass: "#4a9a3a", dirt: "#a06a3a"
  };

  /* ---------- input ---------- */
  var keymap = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
    KeyZ: "a", KeyX: "b", KeyJ: "a", KeyK: "b",
    Enter: "start", Space: "a"
  };
  var keys = { left: false, right: false, up: false, down: false, a: false, b: false, start: false };
  var pressed = {};

  function setKey(name, v) {
    if (!name) return;
    if (v && !keys[name]) pressed[name] = true;
    keys[name] = v;
  }

  function onDown(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    unlock();
    setKey(k, true);
  }
  function onUp(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    setKey(k, false);
  }
  addEventListener("keydown", onDown);
  addEventListener("keyup", onUp);
  addEventListener("blur", function () {
    for (var k in keys) keys[k] = false;
  });

  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) {
    var k = b.getAttribute("data-key");
    var down = function (e) { e.preventDefault(); unlock(); setKey(k, true); b.classList.add("on"); };
    var up = function (e) { e.preventDefault(); setKey(k, false); b.classList.remove("on"); };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("pointerleave", up);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });

  function just(k) { return !!pressed[k]; }

  /* ---------- audio ---------- */
  var ac = null;
  function unlock() {
    if (ac) {
      try { if (ac.state === "suspended") ac.resume(); } catch (e) {}
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    } catch (e) {}
  }
  function tone(freq, dur, type, vol) {
    if (!ac) return;
    try {
      var t0 = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol == null ? 0.045 : vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function noise(dur, vol) {
    if (!ac) return;
    try {
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, n, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ac.createBufferSource(), g = ac.createGain();
      g.gain.value = vol == null ? 0.05 : vol;
      src.buffer = buf;
      src.connect(g).connect(ac.destination);
      src.start();
    } catch (e) {}
  }
  function jingle(kind) {
    var seqs = {
      start: [[523, 0.07], [659, 0.07], [784, 0.1], [1047, 0.14]],
      win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25], [784, 0.1], [1047, 0.3]],
      lose: [[392, 0.12], [330, 0.12], [262, 0.2], [196, 0.3]],
      hit: [[180, 0.05], [120, 0.08]]
    };
    var seq = seqs[kind] || seqs.start;
    seq.forEach(function (s, i) {
      setTimeout(function () { tone(s[0], s[1], "square", 0.05); }, i * 90);
    });
  }

  /* ---------- drawing helpers ---------- */
  function text(str, x, y, color, size, align) {
    ctx.fillStyle = color || C.white;
    ctx.font = "bold " + (size || 8) + "px monospace";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    ctx.fillText(String(str), Math.round(x), Math.round(y));
  }
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color || C.white;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function strokeRect(x, y, w, h, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color || C.white;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x1, y1, x2, y2, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    ctx.stroke();
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }
  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ---------- lifecycle ---------- */
  var mode = "title";
  var score = 0, lives = 3, t = 0, frameN = 0;
  var overMsg = "";
  var game = null;

  function startGame() {
    mode = "play";
    score = 0;
    lives = 3;
    t = 0;
    overMsg = "";
    if (game && game.start) game.start();
    jingle("start");
  }
  function end(win, msg) {
    if (mode !== "play") return;
    mode = win ? "win" : "over";
    overMsg = msg || (win ? "YOU WIN" : "GAME OVER");
    jingle(win ? "win" : "lose");
  }
  function addScore(n) { score += n | 0; }

  function drawHUD() {
    var label = "SCORE " + String(score).padStart(6, "0");
    text(label, 6, 5, C.white, 8);
    for (var i = 0; i < lives; i++) {
      rect(W - 10 - i * 10, 6, 6, 6, C.red);
    }
  }

  function drawTitle() {
    rect(0, 0, W, H, C.black);
    for (var i = 0; i < 60; i++) {
      var x = (i * 73 + frameN * (0.2 + (i % 3) * 0.1)) % W;
      var y = (i * 37) % H;
      rect(x, y, 1, 1, i % 4 ? "#23233a" : "#3c3c5a");
    }
    if (game && game.titleDraw) game.titleDraw(frameN);
    // title plate
    rect(10, 74, W - 20, 66, "rgba(8,8,14,0.86)");
    strokeRect(10, 74, W - 20, 66, C.gray, 1);
    text(game.title || "GAME", W / 2, 86, C.yellow, 18, "center");
    text(game.tagline || "", W / 2, 110, C.cyan, 8, "center");
    var blink = Math.floor(frameN / 24) % 2 === 0;
    if (blink) text("PRESS ENTER / TAP START", W / 2, 126, C.white, 8, "center");
    text(game.controls || "", W / 2, 162, C.gray, 8, "center");
    text("ORIGINAL 8-BIT HOMAGE", W / 2, 190, "#4a4a5e", 8, "center");
  }

  function drawOverlay() {
    rect(0, 0, W, H, "rgba(4,4,8,0.72)");
    var win = mode === "win";
    text(win ? "YOU WIN" : "GAME OVER", W / 2, 78, win ? C.yellow : C.red, 20, "center");
    if (overMsg) text(overMsg, W / 2, 108, C.white, 8, "center");
    text("SCORE " + String(score).padStart(6, "0"), W / 2, 126, C.cyan, 10, "center");
    if (Math.floor(frameN / 24) % 2 === 0) {
      text("PRESS ENTER TO PLAY AGAIN", W / 2, 156, C.white, 8, "center");
    }
  }

  function snapshot() {
    try {
      var d = ctx.getImageData(0, 0, W, H).data;
      var sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4 * 89) {
        sum += d[i] + d[i + 1] + d[i + 2];
        n++;
      }
      return n ? sum / n : 0;
    } catch (e) { return 0; }
  }

  function tick(dt) {
    frameN++;
    if (mode === "title") {
      if (pressed.start || pressed.a || pressed.b) startGame();
    } else if (mode === "play") {
      t += dt;
      if (game.update) game.update(dt);
    } else {
      if (pressed.start || pressed.a || pressed.b) startGame();
    }
    pressed = {};
  }

  function render() {
    if (mode === "title") {
      drawTitle();
      return;
    }
    rect(0, 0, W, H, C.black);
    if (game.draw) game.draw();
    drawHUD();
    if (mode === "over" || mode === "win") drawOverlay();
  }

  var last = 0, acc = 0;
  function loop(ts) {
    if (!last) last = ts;
    var elapsed = Math.min(120, ts - last);
    last = ts;
    acc += elapsed;
    var step = 1000 / 60;
    var guard = 0;
    while (acc >= step && guard++ < 5) {
      tick(step / 1000);
      acc -= step;
    }
    render();
    requestAnimationFrame(loop);
  }

  function boot(cfg) {
    game = cfg || {};
    requestAnimationFrame(loop);
  }

  var api = {
    W: W, H: H, ctx: ctx, cvs: cvs, C: C, keys: keys, just: just,
    sfx: tone, noise: noise, jingle: jingle,
    text: text, rect: rect, strokeRect: strokeRect, circle: circle, line: line,
    clamp: clamp, lerp: lerp, rand: rand, randi: randi, dist: dist, overlap: overlap,
    boot: boot, end: end, addScore: addScore,
    get score() { return score; }, set score(v) { score = v | 0; },
    get lives() { return lives; }, set lives(v) { lives = v | 0; },
    get time() { return t; },
    get frame() { return frameN; },
    get state() { return mode; },
    snapshot: snapshot,
    step: tick,
    paint: render
  };
  window.__NES = api;
  window.NES = api;
  return api;
})();


/* ===== game: crypt-of-the-ember ===== */
/* Crypt of the Ember — a key, a door, and something breathing. */
(function () {
  var px, py, facing, hearts, inv, hasKey, boss, shots, sword, cd, bossDead, msg, dead;

  function reset() {
    px = 40; py = 190; facing = 1; hearts = 3; inv = 0; hasKey = false;
    boss = { x: 150, y: 96, hp: 6, t: 0, flash: 0, dead: false };
    shots = []; sword = 0; cd = 0; bossDead = false; msg = ""; dead = false;
    NES.lives = 0;
  }

  function hurt() {
    if (inv > 0 || dead) return;
    hearts--;
    inv = 1.2;
    NES.noise(0.12, 0.06);
    if (hearts <= 0) { dead = true; NES.end(false, "THE CRYPT KEEPS YOU"); }
  }

  function attack() {
    if (cd > 0) return;
    cd = 0.34; sword = 0.14;
    NES.sfx(760, 0.05, "square", 0.04);
    if (!boss.dead && NES.dist(px, py, boss.x, boss.y) < 28) {
      boss.hp--; boss.flash = 0.15;
      NES.addScore(50);
      NES.sfx(180, 0.08);
      if (boss.hp <= 0) {
        boss.dead = true; bossDead = true;
        NES.addScore(400);
        msg = "THE DOOR OPENS";
        NES.sfx(300, 0.3, "triangle", 0.06);
      }
    }
  }

  function update(dt) {
    if (dead) return;
    cd = Math.max(0, cd - dt);
    sword = Math.max(0, sword - dt);
    inv = Math.max(0, inv - dt);
    boss.flash = Math.max(0, boss.flash - dt);

    var vx = (NES.keys.right ? 1 : 0) - (NES.keys.left ? 1 : 0);
    var vy = (NES.keys.down ? 1 : 0) - (NES.keys.up ? 1 : 0);
    if (vx || vy) {
      var m = vx && vy ? 0.707 : 1;
      px = NES.clamp(px + vx * 84 * m * dt, 16, 240);
      py = NES.clamp(py + vy * 84 * m * dt, 30, 214);
      facing = vx >= 0 ? 1 : -1;
    }
    if (NES.just("a")) attack();

    // key
    if (!hasKey && NES.dist(px, py, 218, 54) < 14) {
      hasKey = true; msg = "KEY TAKEN";
      NES.sfx(660, 0.1); NES.sfx(880, 0.12, "square", 0.05);
    }

    // boss
    if (!boss.dead) {
      var d = NES.dist(px, py, boss.x, boss.y);
      if (d > 26) {
        boss.x += (px - boss.x) / d * 24 * dt;
        boss.y += (py - boss.y) / d * 24 * dt;
      }
      boss.t -= dt;
      if (boss.t <= 0) {
        boss.t = 1.25;
        var a = Math.atan2(py - boss.y, px - boss.x);
        for (var k = -1; k <= 1; k++) {
          shots.push({ x: boss.x, y: boss.y, vx: Math.cos(a + k * 0.42) * 70, vy: Math.sin(a + k * 0.42) * 70, life: 3.2 });
        }
        NES.sfx(140, 0.1, "sine", 0.04);
      }
      if (d < 18) hurt();
    }

    // exit
    if (hasKey && bossDead && px < 46 && py < 60) {
      NES.addScore(300);
      NES.end(true, "OUT OF THE DARK");
      return;
    }

    for (var i = shots.length - 1; i >= 0; i--) {
      var s = shots[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0 || s.x < 8 || s.x > 248 || s.y < 24 || s.y > 226) { shots.splice(i, 1); continue; }
      if (NES.dist(px, py, s.x, s.y) < 8) { shots.splice(i, 1); hurt(); }
    }
  }

  function draw() {
    NES.rect(0, 0, 256, 240, "#120e18");
    // floor tiles
    for (var ty = 24; ty < 228; ty += 16) {
      for (var tx = 8; tx < 248; tx += 16) {
        var alt = ((tx / 16 + ty / 16) | 0) % 2;
        NES.rect(tx, ty, 15, 15, alt ? "#1c1626" : "#171220");
      }
    }
    // walls
    NES.rect(0, 16, 256, 8, "#33263f");
    NES.rect(0, 228, 256, 12, "#33263f");
    NES.rect(0, 16, 8, 224, "#33263f");
    NES.rect(248, 16, 8, 224, "#33263f");

    // door
    NES.rect(18, 28, 26, 30, bossDead && hasKey ? "#e0a040" : "#4a3550");
    NES.rect(22, 32, 18, 22, bossDead && hasKey ? "#f2d24b" : "#2a1c33");
    NES.text(bossDead && hasKey ? "OPEN" : "LOCKED", 31, 60, bossDead && hasKey ? "#f2d24b" : "#6a5a7a", 6, "center");

    // key
    if (!hasKey) {
      NES.rect(216, 50, 8, 4, "#f2d24b");
      NES.rect(220, 54, 3, 7, "#f2d24b");
      NES.text("KEY", 220, 62, "#f2d24b", 6, "center");
    }

    // boss
    if (!boss.dead) {
      var wob = Math.sin(NES.time * 3) * 2;
      NES.circle(boss.x, boss.y + wob, 15, boss.flash > 0 ? "#fff" : "#7a2a6a");
      NES.circle(boss.x, boss.y + wob, 11, "#4a1840");
      NES.circle(boss.x - 5, boss.y + wob - 2, 3, "#f0e0f0");
      NES.circle(boss.x + 5, boss.y + wob - 2, 3, "#f0e0f0");
      NES.circle(boss.x - 5, boss.y + wob - 2, 1.4, "#1a0a18");
      NES.circle(boss.x + 5, boss.y + wob - 2, 1.4, "#1a0a18");
      for (var h = 0; h < boss.hp; h++) NES.rect(100 + h * 7, 20, 5, 3, "#d05ad0");
    }

    // shots
    for (var i = 0; i < shots.length; i++) {
      NES.circle(shots[i].x, shots[i].y, 3, "#f2a04b");
      NES.circle(shots[i].x, shots[i].y, 1.4, "#fff0c0");
    }

    // player
    if (inv <= 0 || Math.floor(NES.time * 14) % 2 === 0) {
      NES.rect(px - 5, py - 10, 10, 13, "#3a5a8a");
      NES.rect(px - 4, py - 15, 8, 6, "#e8b88a");
      NES.rect(px + (facing > 0 ? 2 : -8), py - 12, 8, 3, "#cfd8e8");
      NES.rect(px - 4, py + 3, 3, 4, "#22304a");
      NES.rect(px + 1, py + 3, 3, 4, "#22304a");
    }
    // sword
    if (sword > 0) {
      var sx = px + facing * 16;
      NES.rect(sx - 6, py - 2, 14, 3, "#dfe6f2");
      NES.rect(sx + facing * 4, py - 4, 3, 7, "#9ab0d0");
    }

    for (var hh = 0; hh < hearts; hh++) NES.rect(10 + hh * 9, 20, 6, 6, "#e04040");
    if (msg) NES.text(msg, 128, 232, "#f2d24b", 7, "center");
  }

  NES.boot({
    title: "CRYPT OF THE EMBER",
    tagline: "A KEY, A DOOR, AND SOMETHING BREATHING.",
    controls: "ARROWS MOVE · A SWORD",
    start: reset,
    update: update,
    draw: draw
  });
})();
