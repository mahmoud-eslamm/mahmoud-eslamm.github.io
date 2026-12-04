/* Falling code background for the portfolio.
   Cheap by design: fixed canvas, capped DPR, throttled frames, no shadows,
   paused when the tab is hidden, static frame under prefers-reduced-motion. */
(function () {
  var canvas = document.getElementById('rain');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  /* Soft, rounded glyphs: lowercase latin plus gentle code punctuation.
     No hard katakana, no jagged brackets. */
  var GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789·:~=+-()';
  var HEAD_COLOR = '185,255,225';
  var TRAIL_COLOR = '46,215,165';
  var HEAD_ALPHA = 0.80;   /* desktop */
  var TRAIL_ALPHA = 0.42;
  var HEAD_ALPHA_MOBILE = 0.80;
  var TRAIL_ALPHA_MOBILE = 0.45;
  var headAlpha = HEAD_ALPHA, trailAlpha = TRAIL_ALPHA;

  var dpr = 1, W = 0, H = 0, fontSize = 15, colW = 18, rows = 0, cols = [];
  var timer = 0, paused = false, frameMs = 1000 / 30;
  var wide = false;
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function randChar() { return GLYPHS.charAt((Math.random() * GLYPHS.length) | 0); }

  function makeColumn(x) {
    var len = 11 + ((Math.random() * 14) | 0);
    var chars = [];
    for (var i = 0; i < len; i++) chars.push(randChar());
    return {
      x: x,
      y: -Math.random() * rows,
      speed: 4 + Math.random() * 6,
      len: len,
      chars: chars,
      lastRow: -999
    };
  }

  function setup() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var mobile = W < 700;
    headAlpha = mobile ? HEAD_ALPHA_MOBILE : HEAD_ALPHA;
    trailAlpha = mobile ? TRAIL_ALPHA_MOBILE : TRAIL_ALPHA;
    wide = W > 900;
    frameMs = wide ? 1000 / 24 : 1000 / 30;
    fontSize = mobile ? 13 : 15;
    colW = Math.round(fontSize * (mobile ? 0.95 : 1.15));
    rows = Math.ceil(H / fontSize) + 1;

    var n = Math.max(6, Math.floor(W / colW));
    cols = [];
    for (var i = 0; i < n; i++) {
      var c = makeColumn(i * colW + 1);
      c.y = Math.random() * rows; /* start already on screen, no empty first paint */
      cols.push(c);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.font = fontSize + 'px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textBaseline = 'top';

    /* Two fill styles per frame; per-glyph fade via globalAlpha only. */
    ctx.fillStyle = 'rgb(' + TRAIL_COLOR + ')';
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      for (var t = 1; t < c.len; t++) {
        var row = Math.floor(c.y) - t;
        if (row < 0 || row > rows) continue;
        var a = trailAlpha * (1 - t / c.len);
        if (a <= 0.035) break;
        ctx.globalAlpha = a;
        ctx.fillText(c.chars[t] || '', c.x, row * fontSize);
      }
    }

    ctx.fillStyle = 'rgb(' + HEAD_COLOR + ')';
    ctx.globalAlpha = headAlpha;
    for (var j = 0; j < cols.length; j++) {
      var h = cols[j];
      var hr = Math.floor(h.y);
      if (hr < 0 || hr > rows) continue;
      ctx.fillText(h.chars[0] || '', h.x, hr * fontSize);
    }
    ctx.globalAlpha = 1;
  }

  function step(dt) {
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      c.y += c.speed * dt;
      var headRow = Math.floor(c.y);
      if (headRow !== c.lastRow) {
        c.chars.pop();
        c.chars.unshift(randChar());
        c.lastRow = headRow;
      }
      if (c.y - c.len > rows) {
        var fresh = makeColumn(c.x);
        fresh.y = -Math.random() * 12;
        cols[i] = fresh;
      }
    }
  }

  function tick() {
    if (paused || document.hidden) return;
    step(frameMs / 1000);
    draw();
  }

  function start() {
    if (reduce && reduce.matches) { draw(); return; }
    if (!timer) timer = window.setInterval(tick, frameMs);
  }

  function stop() {
    if (timer) { window.clearInterval(timer); timer = 0; }
  }

  setup();
  if (reduce && reduce.matches) {
    draw(); /* static frame, no motion */
  } else {
    start();
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      setup();
      if (reduce && reduce.matches) draw();
    }, 180);
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    paused = document.hidden;
  });

  if (reduce && reduce.addEventListener) {
    reduce.addEventListener('change', function () {
      if (reduce.matches) { stop(); draw(); }
      else { start(); }
    });
  }
})();
