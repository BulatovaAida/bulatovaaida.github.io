/* Приложение: маршруты, экраны, прогресс. */
(function () {
  var cat = EGE.catalog, $app = document.getElementById('app');

  /* ---------- прогресс (localStorage) ---------- */
  var KEY = 'egeprof.progress.v1', mem = {};
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return mem; } }
  function save(d) { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* приватный режим */ } }
  var progress = {
    get: function (id) { return load()[id]; },
    record: function (id, ok) {
      var d = load(), r = d[id] || { tries: 0, ok: 0 };
      r.tries++; if (ok) r.ok++; r.last = ok ? 1 : 0; r.at = Date.now(); d[id] = r; save(d);
    },
    stats: function (tasks) {
      var d = load(), s = { total: tasks.length, solved: 0, wrong: 0, fresh: 0 };
      tasks.forEach(function (t) { var r = d[t.id]; if (!r) s.fresh++; else if (r.last) s.solved++; else s.wrong++; });
      return s;
    },
    reset: function (tasks) { var d = load(); tasks.forEach(function (t) { delete d[t.id]; }); save(d); }
  };
  EGE.progress = progress;

  /* ---------- выборки ---------- */
  function num(n) { return cat.numbers.filter(function (x) { return x.n === n; })[0]; }
  function topic(id) { return cat.topics.filter(function (x) { return x.id === id; })[0]; }
  function tasksFor(scope) {
    return EGE.tasks.filter(function (t) {
      if (scope.n && t.n !== scope.n) return false;
      if (scope.numbers && scope.numbers.indexOf(t.n) < 0) return false;
      if (scope.sub && t.sub !== scope.sub) return false;
      return true;
    });
  }
  function numbersOfTopic(id, part) {
    return cat.numbers.filter(function (x) { return x.topic === id && (!part || x.part === part); });
  }
  /* номер, у которого есть теория для подтемы */
  function theoryForSub(nums, sub) {
    var hit = nums.filter(function (x) { return x.theory && (!sub || (x.subs || []).indexOf(sub) >= 0); })[0];
    return hit ? hit.theory + (sub ? '?only=' + sub : '') : null;
  }

  /* ---------- утилиты ---------- */
  function srcGroup(t) { return String(t.src || 'Без источника').split(' · ')[0]; }
  /* «a⃗» (U+20D7): стрелки нет в шрифтах — рисуем её стилем .vec */
  function vecHtml(s) { return s.replace(/([A-Z]{2}|[A-Za-z])⃗/g, '<span class="vec">$1</span>'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bar(s) {
    if (!s.total) return '<div class="pbar empty"><span>заданий пока нет</span></div>';
    var w = function (x) { return (x / s.total * 100).toFixed(2) + '%'; };
    return '<div class="pbar" role="img" aria-label="Решено ' + s.solved + ' из ' + s.total + '">' +
      '<i class="ok" style="width:' + w(s.solved) + '"></i><i class="bad" style="width:' + w(s.wrong) + '"></i></div>';
  }
  function statLine(s) {
    if (!s.total) return '<span class="muted">скоро</span>';
    return '<b>' + s.solved + '</b> из ' + s.total + ' решено' + (s.wrong ? ' · <span class="bad-t">' + s.wrong + ' с ошибкой</span>' : '');
  }
  function crumbs(list) {
    return '<nav class="crumbs">' + list.map(function (c, i) {
      return i < list.length - 1 ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span>' + esc(c[0]) + '</span>';
    }).join('<i>/</i>') + '</nav>';
  }
  function pref(k, v) {
    try { if (v === undefined) return localStorage.getItem('egeprof.' + k); localStorage.setItem('egeprof.' + k, v); } catch (e) { return null; }
  }

  /* ---------- экраны ---------- */
  function viewHome() {
    document.title = 'ЕГЭ профиль · справочник-тренажёр';
    $app.innerHTML =
      '<header class="hero"><div class="in">' +
      '<div class="kicker">ЕГЭ · профильная математика</div>' +
      '<h1>Справочник<span>-тренажёр</span></h1>' +
      '<p class="lead">Выберите часть экзамена. Дальше идите по номерам или по темам: сначала теория, потом отработка на заданиях.</p>' +
      '</div></header>' +
      '<main class="in grid2">' + cat.parts.map(function (p) {
        var nums = cat.numbers.filter(function (x) { return x.part === p.id; });
        var s = progress.stats(tasksFor({ numbers: nums.map(function (x) { return x.n; }) }));
        return '<a class="card big" href="#/p' + p.id + '"><div class="ct">' + p.title + '</div><div class="cs">' + p.sub + '</div>' +
          bar(s) + '<div class="cm">' + statLine(s) + '</div></a>';
      }).join('') + '</main>' +
      '<p class="in foot muted">' + esc(cat.formatNote) + '</p>';
  }

  function viewPart(part) {
    var p = cat.parts[part - 1]; if (!p) return go('#/');
    var mode = pref('mode') || 'num';
    var nums = cat.numbers.filter(function (x) { return x.part === part; });
    document.title = p.title + ' · ЕГЭ профиль';
    var body;
    if (mode === 'num') {
      body = '<div class="grid">' + nums.map(function (x) {
        var s = progress.stats(tasksFor({ n: x.n })), off = !s.total && !x.theory;
        return '<a class="card' + (off ? ' off' : '') + '" href="#/n/' + x.n + '">' +
          '<div class="no">№' + x.n + (x.isNew ? ' <em>новое</em>' : '') + '</div><div class="ct">' + esc(x.title) + '</div>' +
          bar(s) + '<div class="cm">' + statLine(s) + '</div></a>';
      }).join('') + '</div>';
    } else {
      var seen = {};
      body = '<div class="grid">' + nums.filter(function (x) { if (seen[x.topic]) return false; return (seen[x.topic] = 1); }).map(function (x) {
        var t = topic(x.topic), tn = numbersOfTopic(t.id, part);
        var s = progress.stats(tasksFor({ numbers: tn.map(function (y) { return y.n; }) })), off = !s.total;
        return '<a class="card' + (off ? ' off' : '') + '" href="#/t/' + part + '/' + t.id + '">' +
          '<div class="no">' + tn.map(function (y) { return '№' + y.n; }).join(', ') + '</div><div class="ct">' + esc(t.title) + '</div>' +
          bar(s) + '<div class="cm">' + statLine(s) + '</div></a>';
      }).join('') + '</div>';
    }
    $app.innerHTML = '<div class="in page">' + crumbs([['Главная', '#/'], [p.title]]) +
      '<div class="ph"><h1>' + p.title + '</h1>' +
      '<div class="seg" role="tablist"><button data-m="num" class="' + (mode === 'num' ? 'on' : '') + '">По номерам</button>' +
      '<button data-m="topic" class="' + (mode === 'topic' ? 'on' : '') + '">По темам</button></div></div>' +
      body + '</div>';
    $app.querySelectorAll('.seg button').forEach(function (b) {
      b.onclick = function () { pref('mode', b.dataset.m); viewPart(part); };
    });
  }

  /* Тема: список подтем */
  function viewTopic(part, id) {
    var t = topic(id); if (!t) return go('#/p' + part);
    var nums = numbersOfTopic(id, part), withSubs = nums.filter(function (x) { return x.subs; })[0];
    document.title = t.title + ' · ЕГЭ профиль';
    var all = tasksFor({ numbers: nums.map(function (x) { return x.n; }) });
    var cards = '<a class="card wide" href="#/t/' + part + '/' + id + '/all"><div class="ct">Вся тема целиком</div>' +
      bar(progress.stats(all)) + '<div class="cm">' + statLine(progress.stats(all)) + '</div></a>';
    if (withSubs) cards += withSubs.subs.map(function (sid, i) {
      var s = progress.stats(tasksFor({ numbers: nums.map(function (x) { return x.n; }), sub: sid }));
      return '<a class="card" href="#/t/' + part + '/' + id + '/' + sid + '"><div class="no">§' + (i + 1) + '</div><div class="ct">' + esc(cat.subtopics[sid]) + '</div>' +
        bar(s) + '<div class="cm">' + statLine(s) + '</div></a>';
    }).join('');
    $app.innerHTML = '<div class="in page">' + crumbs([['Главная', '#/'], [cat.parts[part - 1].title, '#/p' + part], [t.title]]) +
      '<div class="ph"><h1>' + esc(t.title) + '</h1><div class="muted">' + nums.map(function (x) { return '№' + x.n; }).join(', ') + '</div></div>' +
      (all.length || withSubs ? '<div class="grid">' + cards + '</div>' : '<p class="empty-note">Теория и задания по этой теме ещё не добавлены.</p>') + '</div>';
  }

  /* Учебная страница: Теория → Отработка */
  function viewStudy(o) {
    var tasks = tasksFor(o.scope), s = progress.stats(tasks);
    document.title = o.title + ' · ЕГЭ профиль';
    var step = o.step || (o.theory ? 'theory' : 'practice');
    var subs = o.subs || [];
    var srcs = []; tasks.forEach(function (t) { var g = srcGroup(t); if (srcs.indexOf(g) < 0) srcs.push(g); });
    var cnt = pref('count') || '10', ord = pref('order') || 'unsolved';

    var theory = o.theory
      ? '<div class="theory"><iframe src="' + o.theory + '" title="Теория"></iframe></div>' +
        '<div class="theory-bar"><a class="muted" href="' + o.theory + '" target="_blank" rel="noopener">Открыть теорию отдельно ↗</a>' +
        '<button class="btn" data-step="practice">Перейти к отработке →</button></div>'
      : '<p class="empty-note">Теория по этому разделу ещё не добавлена.</p>';

    var practice = !tasks.length ? '<p class="empty-note">Заданий пока нет.</p>' :
      '<section class="panel">' +
        '<div class="stats"><div><b class="big-n">' + s.solved + '</b><span>решено</span></div>' +
        '<div><b class="big-n bad-t">' + s.wrong + '</b><span>с ошибкой</span></div>' +
        '<div><b class="big-n">' + s.fresh + '</b><span>не начато</span></div>' +
        '<div><b class="big-n muted">' + s.total + '</b><span>всего в банке</span></div></div>' + bar(s) +
        (subs.length ? '<h3>Подтемы</h3><div class="chips">' + subs.map(function (sid) {
          var ss = progress.stats(tasksFor({ n: o.scope.n, numbers: o.scope.numbers, sub: sid }));
          return '<label class="chip"><input type="checkbox" value="' + sid + '" checked><span>' + esc(cat.subtopics[sid]) + ' <small>' + ss.solved + '/' + ss.total + '</small></span></label>';
        }).join('') + '</div>' : '') +
        (srcs.length > 1 ? '<h3>Источники</h3><div class="chips" id="src">' + srcs.map(function (g) {
          var ss = progress.stats(tasks.filter(function (t) { return srcGroup(t) === g; }));
          return '<label class="chip"><input type="checkbox" value="' + esc(g) + '" checked><span>' + esc(g) + ' <small>' + ss.solved + '/' + ss.total + '</small></span></label>';
        }).join('') + '</div>' : '') +
        '<h3>Сколько заданий</h3><div class="seg" id="cnt">' + ['5', '10', '20', 'all'].map(function (v) {
          return '<button data-v="' + v + '" class="' + (cnt === v ? 'on' : '') + '">' + (v === 'all' ? 'Все' : v) + '</button>';
        }).join('') + '</div>' +
        '<h3>Какие задания</h3><div class="seg" id="ord">' + [['unsolved', 'Сначала нерешённые'], ['wrong', 'Только ошибки'], ['random', 'Вперемешку']].map(function (v) {
          return '<button data-v="' + v[0] + '" class="' + (ord === v[0] ? 'on' : '') + '">' + v[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="row-end"><button class="btn link" id="reset">Сбросить прогресс</button><button class="btn" id="start">Начать отработку</button></div>' +
      '</section>';

    $app.innerHTML = '<div class="in page">' + crumbs(o.crumbs) +
      '<div class="ph"><h1>' + esc(o.title) + '</h1>' +
      '<div class="steps"><button data-step="theory" class="' + (step === 'theory' ? 'on' : '') + '"><i>1</i>Теория</button>' +
      '<button data-step="practice" class="' + (step === 'practice' ? 'on' : '') + '"><i>2</i>Отработка</button></div></div>' +
      (step === 'theory' ? theory : practice) + '</div>';

    $app.querySelectorAll('[data-step]').forEach(function (b) {
      b.onclick = function () { o.step = b.dataset.step; viewStudy(o); window.scrollTo(0, 0); };
    });
    if (step !== 'practice' || !tasks.length) return;
    ['cnt', 'ord'].forEach(function (id) {
      $app.querySelectorAll('#' + id + ' button').forEach(function (b) {
        b.onclick = function () {
          pref(id === 'cnt' ? 'count' : 'order', b.dataset.v);
          $app.querySelectorAll('#' + id + ' button').forEach(function (x) { x.classList.toggle('on', x === b); });
        };
      });
    });
    $app.querySelector('#reset').onclick = function () {
      if (this.dataset.armed) { progress.reset(tasks); viewStudy(o); return; }
      this.dataset.armed = 1; this.textContent = 'Точно сбросить? Нажмите ещё раз';
    };
    $app.querySelector('#start').onclick = function () {
      var picked = Array.prototype.map.call($app.querySelectorAll('.chips:not(#src) .chip input:checked'), function (i) { return i.value; });
      var pickedSrc = Array.prototype.map.call($app.querySelectorAll('#src .chip input:checked'), function (i) { return i.value; });
      var pool = subs.length ? tasks.filter(function (t) { return picked.indexOf(t.sub) >= 0; }) : tasks;
      if (srcs.length > 1) pool = pool.filter(function (t) { return pickedSrc.indexOf(srcGroup(t)) >= 0; });
      var ord2 = pref('order') || 'unsolved', c = pref('count') || '10';
      startSession(pool, ord2, c === 'all' ? Infinity : +c, o);
    };
  }

  /* ---------- сессия тренировки ---------- */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var session = null;

  function startSession(pool, order, count, back) {
    var list;
    if (order === 'wrong') list = shuffle(pool.filter(function (t) { var r = progress.get(t.id); return r && !r.last; }));
    else if (order === 'random') list = shuffle(pool);
    else {
      var rank = function (t) { var r = progress.get(t.id); return !r ? 0 : (!r.last ? 1 : 2); };
      list = shuffle(pool).sort(function (a, b) { return rank(a) - rank(b); });
    }
    list = list.slice(0, count);
    if (!list.length) { alertBox('Подходящих заданий нет. Выберите другие настройки.'); return; }
    session = { list: list, i: 0, res: [], back: back };
    go('#/train');
  }

  function alertBox(msg) {
    var p = $app.querySelector('.panel'); if (!p) return;
    var n = p.querySelector('.warn') || document.createElement('p'); n.className = 'warn'; n.textContent = msg; p.appendChild(n);
  }

  function viewTrain() {
    if (!session) return go('#/');
    if (session.i >= session.list.length) return viewSummary();
    var t = session.list[session.i], k = session.i + 1, N = session.list.length;
    document.title = 'Задание ' + k + ' из ' + N + ' · ЕГЭ профиль';
    $app.innerHTML = '<div class="in page train">' +
      '<div class="th"><button class="btn link" id="quit">← Выйти</button>' +
      '<div class="tprog"><span>Задание ' + k + ' из ' + N + '</span><div class="dots">' + session.list.map(function (_, i) {
        var r = session.res[i]; return '<i class="' + (r === true ? 'ok' : r === false ? 'bad' : i === session.i ? 'cur' : '') + '"></i>';
      }).join('') + '</div></div>' +
      '<div class="tsub muted">' + esc(cat.subtopics[t.sub] || '') + '</div></div>' +
      '<div class="tools" role="toolbar" aria-label="Черновик">' +
        '<button data-tool="hand" title="Листать (без рисования)">✋</button>' +
        '<button data-tool="pen" class="on" title="Маркер">✎ Маркер</button>' +
        '<span class="colors">' + ['#FFD166', '#7EE0A1', '#FF7D8E', '#E3E8F1'].map(function (c, i) {
          return '<button data-color="' + c + '" class="' + (i === 0 ? 'on' : '') + '" style="--c:' + c + '" aria-label="Цвет"></button>';
        }).join('') + '</span>' +
        '<button data-tool="eraser" title="Ластик">⌫ Ластик</button>' +
        '<button id="undo" title="Отменить">↶</button><button id="clear" title="Стереть всё">Очистить</button>' +
      '</div>' +
      '<div class="stage"><canvas class="task" aria-label="Условие задания"></canvas><canvas class="draw"></canvas></div>' +
      '<form class="answer" autocomplete="off"><label for="ans">Ответ</label>' +
        '<input id="ans" inputmode="decimal" placeholder="Ответ: 12 или 0,5" autocomplete="off">' +
        '<button class="btn" type="submit">Проверить</button></form>' +
      '<div class="fb" aria-live="polite"></div>' +
      '</div>';

    var stage = $app.querySelector('.stage'), tc = $app.querySelector('canvas.task'), dc = $app.querySelector('canvas.draw');
    var board = new EGE.trainer.Board(dc);
    var touch = matchMedia('(pointer: coarse)').matches;
    function setTool(name) {
      board.setTool(name);
      $app.querySelectorAll('[data-tool]').forEach(function (b) { b.classList.toggle('on', b.dataset.tool === name); });
    }
    setTool(touch ? 'hand' : 'pen');
    function layout() {
      var W = Math.floor(stage.clientWidth);
      EGE.trainer.renderTask(tc, t, W).then(function (H) { board.resize(W, H); });
    }
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(layout);
    var rt; window.onresize = function () { clearTimeout(rt); rt = setTimeout(layout, 120); };
    tc.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    dc.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    $app.querySelectorAll('[data-tool]').forEach(function (b) { b.onclick = function () { setTool(b.dataset.tool); }; });
    $app.querySelectorAll('[data-color]').forEach(function (b) {
      b.onclick = function () {
        board.color = b.dataset.color; setTool('pen');
        $app.querySelectorAll('[data-color]').forEach(function (x) { x.classList.toggle('on', x === b); });
      };
    });
    $app.querySelector('#undo').onclick = function () { board.undo(); };
    $app.querySelector('#clear').onclick = function () { board.clear(); };
    $app.querySelector('#quit').onclick = function () { var b = session.back; session = null; window.onresize = null; b.step = 'practice'; viewStudy(b); };

    var form = $app.querySelector('.answer'), inp = $app.querySelector('#ans'), fb = $app.querySelector('.fb');
    var answered = session.res[session.i] !== undefined;
    if (!touch) inp.focus();
    form.onsubmit = function (e) {
      e.preventDefault();
      if (answered) { next(); return; }
      if (!inp.value.trim()) { inp.focus(); return; }
      var ok = EGE.trainer.checkAnswer(inp.value, t.ans);
      answered = true; session.res[session.i] = ok; progress.record(t.id, ok);
      inp.readOnly = true; form.classList.add(ok ? 'ok' : 'bad');
      form.querySelector('button').textContent = session.i + 1 < N ? 'Дальше →' : 'Итоги →';
      fb.innerHTML = (ok ? '<p class="res ok">Верно!</p>' : '<p class="res bad">Неверно. Правильный ответ: <b>' + esc(t.ans) + '</b></p>') +
        (t.sol ? '<details' + (ok ? '' : ' open') + '><summary>Как решать</summary><p>' + vecHtml(esc(t.sol)) + '</p></details>' : '') +
        '<p class="muted src">Источник: ' + esc(t.src) + '</p>';
      var dots = $app.querySelectorAll('.dots i'); dots[session.i].className = ok ? 'ok' : 'bad';
      form.querySelector('button').focus();
    };
    function next() { session.i++; window.onresize = null; viewTrain(); window.scrollTo(0, 0); }
  }

  function viewSummary() {
    window.onresize = null;
    var ok = session.res.filter(function (x) { return x; }).length, N = session.list.length;
    var wrong = session.list.filter(function (_, i) { return !session.res[i]; });
    $app.innerHTML = '<div class="in page"><div class="summary panel">' +
      '<div class="kicker">Итоги</div><h1>' + ok + ' из ' + N + '</h1>' +
      '<p class="lead">' + (ok === N ? 'Все верно. Отличная работа!' : 'Ошибки сохранились в прогрессе. Их можно прорешать отдельно.') + '</p>' +
      '<ol class="rl">' + session.list.map(function (t, i) {
        return '<li class="' + (session.res[i] ? 'ok' : 'bad') + '"><span>' + esc(t.id) + '</span> ' + esc(cat.subtopics[t.sub] || '') + ' — ' + (session.res[i] ? 'верно' : 'ответ ' + esc(t.ans)) + '</li>';
      }).join('') + '</ol>' +
      '<div class="row-end">' + (wrong.length ? '<button class="btn link" id="again">Прорешать ошибки (' + wrong.length + ')</button>' : '') +
      '<button class="btn" id="back">К разделу</button></div></div></div>';
    var back = session.back;
    $app.querySelector('#back').onclick = function () { session = null; back.step = 'practice'; viewStudy(back); };
    var ag = $app.querySelector('#again');
    if (ag) ag.onclick = function () { session = { list: shuffle(wrong), i: 0, res: [], back: back }; viewTrain(); };
  }

  /* ---------- маршруты ---------- */
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  function route() {
    window.onresize = null; window.scrollTo(0, 0);
    var h = location.hash.replace(/^#\/?/, ''), p = h.split('/');
    if (!h) return viewHome();
    if (/^p[12]$/.test(p[0])) return viewPart(+p[0][1]);
    if (p[0] === 'train') return viewTrain();
    if (p[0] === 'n' && num(+p[1])) {
      var x = num(+p[1]), part = cat.parts[x.part - 1];
      return viewStudy({
        title: '№' + x.n + ' · ' + x.title, scope: { n: x.n }, theory: x.theory, subs: x.subs,
        crumbs: [['Главная', '#/'], [part.title, '#/p' + x.part], ['№' + x.n]]
      });
    }
    if (p[0] === 't' && p[3]) {
      var pt = +p[1], t = topic(p[2]); if (!t) return go('#/');
      var nums = numbersOfTopic(t.id, pt), sub = p[3] === 'all' ? null : p[3];
      return viewStudy({
        title: sub ? cat.subtopics[sub] : t.title + ': вся тема',
        scope: { numbers: nums.map(function (y) { return y.n; }), sub: sub },
        theory: theoryForSub(nums, sub), subs: sub ? [] : (nums.filter(function (y) { return y.subs; })[0] || {}).subs,
        crumbs: [['Главная', '#/'], [cat.parts[pt - 1].title, '#/p' + pt], [t.title, '#/t/' + pt + '/' + t.id], [sub ? cat.subtopics[sub] : 'Вся тема']]
      });
    }
    if (p[0] === 't' && p[2]) return viewTopic(+p[1], p[2]);
    go('#/');
  }
  window.addEventListener('hashchange', route);
  route();
})();
