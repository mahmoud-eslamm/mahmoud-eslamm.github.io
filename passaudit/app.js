// UI logic. The checking/generating logic lives in engine.js.
(function () {
  var LABEL_AR = { 'very weak': 'ضعيفة جدا', weak: 'ضعيفة', fair: 'متوسطة', strong: 'قوية', 'very strong': 'قوية جدا' };
  var ISSUE_AR = {
    'appears in common-password lists': 'موجودة في قوائم الباسوردات الشائعة',
    'shorter than 8 characters': 'أقصر من 8 حروف',
    'shorter than 12 characters': 'أقصر من 12 حرف',
    'contains a dictionary word': 'فيها كلمة من القاموس',
    'contains a sequence (abc, 123, qwe...)': 'فيها تسلسل (abc، 123، qwe...)',
    'contains repeated characters (aaa)': 'فيها حروف مكررة (aaa)',
    'digits only': 'أرقام بس',
    'letters only': 'حروف بس',
    'ends with a year': 'بتنتهي بسنة',
    'empty password': 'فاضية'
  };
  var $ = function (id) { return document.getElementById(id); };
  var state = { words: 5, separator: '-', capitalize: false, digit: true, pass: '' };

  function showError(err) {
    var msg = String((err && err.message) || err);
    $('error-text').textContent = 'الأداة ماقدرتش تشتغل على المتصفح ده: ' + msg + '. جرّب تفتح الصفحة في Chrome أو Safari العادي.';
    $('error').hidden = false;
  }
  function clearError() { $('error').hidden = true; }

  function renderCheck(value) {
    var box = $('check-result');
    box.textContent = '';
    if (!value) { $('check-hint').hidden = false; return; }
    $('check-hint').hidden = true;
    var c = PassAudit.paCheck(value);
    var tone = c.score < 40 ? 'pa-bad' : c.score < 70 ? 'pa-mid' : 'pa-good';
    var div = document.createElement('div');
    div.className = 'pa-result ' + tone;
    var line = document.createElement('div');
    line.className = 'pa-scoreline';
    line.innerHTML = '<span class="pa-score" dir="ltr"></span><span class="pa-of">من 100</span><span class="pa-badge"></span>';
    line.children[0].textContent = c.score;
    line.children[2].textContent = LABEL_AR[c.label] || c.label;
    div.appendChild(line);
    var bar = document.createElement('div');
    bar.className = 'pa-bar';
    bar.innerHTML = '<div class="pa-fill"></div>';
    bar.firstChild.style.width = c.score + '%';
    div.appendChild(bar);
    var note = document.createElement('p');
    note.className = 'pa-note';
    note.innerHTML = 'الإنتروبيا التقديرية: <bdi></bdi> بت قبل الخصومات.';
    note.querySelector('bdi').textContent = c.entropy;
    div.appendChild(note);
    if (c.issues.length) {
      var ul = document.createElement('ul');
      ul.className = 'pa-issues';
      c.issues.forEach(function (i) {
        var li = document.createElement('li');
        li.textContent = ISSUE_AR[i] || i;
        ul.appendChild(li);
      });
      div.appendChild(ul);
    } else {
      var ok = document.createElement('p');
      ok.className = 'pa-note';
      ok.textContent = 'مفيش ملاحظات، شكلها كويسة.';
      div.appendChild(ok);
    }
    box.appendChild(div);
  }

  function generate() {
    var g = PassAudit.paGenerate(state.words, state.separator, state.capitalize, state.digit);
    state.pass = g.passphrase;
    $('gen-text').textContent = g.passphrase;
    $('gen-entropy').textContent = g.entropy;
    $('gen-result').hidden = false;
    $('copy').textContent = 'انسخ الـpassphrase';
  }

  function guard(fn) {
    return function () {
      try { fn.apply(null, arguments); clearError(); } catch (err) { showError(err); }
    };
  }
  function toggle(btn, key) {
    btn.addEventListener('click', function () {
      state[key] = !state[key];
      btn.classList.toggle('is-on', state[key]);
      btn.setAttribute('aria-pressed', String(state[key]));
    });
  }

  $('pa-password').addEventListener('input', guard(function (e) { renderCheck(e.target.value); }));
  $('pa-words').addEventListener('input', function (e) {
    state.words = Number(e.target.value);
    $('words-count').textContent = state.words;
  });
  document.querySelectorAll('[data-sep]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.separator = b.getAttribute('data-sep');
      document.querySelectorAll('[data-sep]').forEach(function (o) {
        var on = o === b;
        o.classList.toggle('is-on', on);
        o.setAttribute('aria-pressed', String(on));
      });
    });
  });
  toggle($('cap'), 'capitalize');
  toggle($('digit'), 'digit');
  $('generate').addEventListener('click', guard(generate));
  $('copy').addEventListener('click', function () {
    var done = function () { $('copy').textContent = 'اتنسخت'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.pass).then(done, done);
    } else {
      var t = document.createElement('textarea');
      t.value = state.pass; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(t); done();
    }
  });
  guard(generate)();

  // Code-rain background (skipped when the user prefers reduced motion).
  var cv = $('rain');
  var ctx = cv.getContext('2d');
  if (ctx && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var glyphs = '01abcdef<>/{}#$%&*+=';
    var size = 16, cols = [], last = 0;
    var resize = function () {
      var r = cv.getBoundingClientRect();
      cv.width = Math.max(1, Math.floor(r.width));
      cv.height = Math.max(1, Math.floor(r.height));
      cols = Array.from({ length: Math.ceil(cv.width / size) }, function () { return Math.random() * -40; });
    };
    resize();
    window.addEventListener('resize', resize);
    var tick = function (t) {
      requestAnimationFrame(tick);
      if (t - last < 70) return;
      last = t;
      ctx.fillStyle = 'rgba(7,11,16,0.14)';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.font = size + 'px monospace';
      cols.forEach(function (y, i) {
        ctx.fillStyle = Math.random() > 0.96 ? '#c8fff0' : '#00ff9c';
        ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * size, y * size);
        cols[i] = y * size > cv.height && Math.random() > 0.97 ? 0 : y + 1;
      });
    };
    requestAnimationFrame(tick);
  }
})();
