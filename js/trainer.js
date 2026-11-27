/* Тренажёр: рендер условия в картинку (canvas — текст нельзя выделить и скопировать),
   слой маркера/ластика поверх, проверка ответа. */
(function () {
  var C = {
    sheet: '#141B27', ink: '#E3E8F1', muted: '#9AA5B8', rule: '#283245', grid: '#1D2636',
    accent: '#84A9FF', mark: '#FF7D8E'
  };
  var FONT_BODY = '"Literata", "PT Serif", Georgia, serif';

  /* ---------- геометрия чертежа ---------- */
  function resolvePoints(spec) {
    var out = {}, pending = Object.keys(spec), guard = 0;
    function P(k) { return out[k]; }
    while (pending.length && guard++ < 20) {
      pending = pending.filter(function (k) {
        var v = spec[k], r = null;
        if (Array.isArray(v)) r = v;
        else if (v.mid && P(v.mid[0]) && P(v.mid[1])) {
          var a = P(v.mid[0]), b = P(v.mid[1]); r = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        } else if (v.on && P(v.on[0]) && P(v.on[1])) {
          var a2 = P(v.on[0]), b2 = P(v.on[1]), t = v.on[2]; r = [a2[0] + (b2[0] - a2[0]) * t, a2[1] + (b2[1] - a2[1]) * t];
        } else if (v.foot && P(v.foot[0]) && P(v.foot[1]) && P(v.foot[2])) {
          var p = P(v.foot[0]), A = P(v.foot[1]), B = P(v.foot[2]);
          var dx = B[0] - A[0], dy = B[1] - A[1], tt = ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / (dx * dx + dy * dy);
          r = [A[0] + dx * tt, A[1] + dy * tt];
        } else if (v.inter && v.inter.every(P)) {
          var p1 = P(v.inter[0]), p2 = P(v.inter[1]), p3 = P(v.inter[2]), p4 = P(v.inter[3]);
          var d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
          var u = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / d;
          r = [p1[0] + u * (p2[0] - p1[0]), p1[1] + u * (p2[1] - p1[1])];
        } else if (v.pol && P(v.pol[0])) {
          var c = P(v.pol[0]), rad = v.pol[2] * Math.PI / 180; r = [c[0] + v.pol[1] * Math.cos(rad), c[1] - v.pol[1] * Math.sin(rad)];
        } else if (v.tan && P(v.tan[0])) {
          var c2 = P(v.tan[0]), R = v.tan[1], mid = (v.tan[2] + v.tan[3]) / 2 * Math.PI / 180,
              half = (v.tan[3] - v.tan[2]) / 2 * Math.PI / 180, dist = R / Math.cos(half);
          r = [c2[0] + dist * Math.cos(mid), c2[1] - dist * Math.sin(mid)];
        }
        if (r) { out[k] = r; return false; }
        return true;
      });
    }
    return out;
  }

  function figBounds(fig, pts) {
    var xs = [], ys = [];
    Object.keys(pts).forEach(function (k) { xs.push(pts[k][0]); ys.push(pts[k][1]); });
    (fig.circ || []).forEach(function (c) {
      var o = typeof c[0] === 'string' ? pts[c[0]] : c[0];
      xs.push(o[0] - c[1], o[0] + c[1]); ys.push(o[1] - c[1], o[1] + c[1]);
    });
    return { x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), y0: Math.min.apply(0, ys), y1: Math.max.apply(0, ys) };
  }

  function drawFigure(ctx, fig, box) {
    var raw = resolvePoints(fig.pts), b = figBounds(fig, raw);
    var pad = 22, bw = b.x1 - b.x0 || 1, bh = b.y1 - b.y0 || 1;
    var s = Math.min((box.w - 2 * pad) / bw, (box.h - 2 * pad) / bh);
    var ox = box.x + (box.w - bw * s) / 2, oy = box.y + (box.h - bh * s) / 2;
    var pts = {};
    Object.keys(raw).forEach(function (k) { pts[k] = [ox + (raw[k][0] - b.x0) * s, oy + (raw[k][1] - b.y0) * s]; });

    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    function line(name, dashed) {
      var a = pts[name[0]], z = pts[name[1]]; if (!a || !z) return; /* 'AB' или ['_M', '_N'] для длинных имён */
      ctx.setLineDash(dashed ? [6, 5] : []);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(z[0], z[1]); ctx.stroke();
    }
    (fig.circ || []).forEach(function (c) {
      var o = typeof c[0] === 'string' ? pts[c[0]] : c[0];
      ctx.setLineDash([]); ctx.beginPath(); ctx.arc(o[0], o[1], c[1] * s, 0, Math.PI * 2); ctx.stroke();
    });
    (fig.seg || []).forEach(function (n) { line(n, false); });
    ctx.lineWidth = 1.6; (fig.dash || []).forEach(function (n) { line(n, true); });
    ctx.setLineDash([]);

    /* прямые углы: квадратик в вершине (средняя буква) */
    ctx.strokeStyle = C.accent; ctx.lineWidth = 1.5;
    (fig.right || []).forEach(function (r) {
      var p = pts[r[0]], v = pts[r[1]], q = pts[r[2]]; if (!p || !v || !q) return;
      var k = 11;
      function u(a) { var dx = a[0] - v[0], dy = a[1] - v[1], l = Math.hypot(dx, dy) || 1; return [dx / l * k, dy / l * k]; }
      var e1 = u(p), e2 = u(q);
      ctx.beginPath(); ctx.moveTo(v[0] + e1[0], v[1] + e1[1]); ctx.lineTo(v[0] + e1[0] + e2[0], v[1] + e1[1] + e2[1]);
      ctx.lineTo(v[0] + e2[0], v[1] + e2[1]); ctx.stroke();
    });

    /* точки и подписи */
    var keys = Object.keys(pts), cx = 0, cy = 0;
    keys.forEach(function (k) { cx += pts[k][0]; cy += pts[k][1]; }); cx /= keys.length; cy /= keys.length;
    ctx.fillStyle = C.ink;
    (fig.dots || []).forEach(function (k) { var p = pts[k]; ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, Math.PI * 2); ctx.fill(); });
    ctx.font = 'italic 19px ' + FONT_BODY; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    keys.forEach(function (k) {
      if (k.charAt(0) === '_') return; /* служебная точка (например, центр без подписи) */
      var p = pts[k], dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy);
      if (l < 12) { dx = 0.7; dy = -0.7; l = 1; } /* точка в центре (например, O) — подпись вверх-вправо */
      ctx.fillText(k, p[0] + dx / l * 15, p[1] + dy / l * 15);
    });
    ctx.restore();
  }

  /* ---------- клетчатое поле: fig.grid {axes}, fig.vec [[имя, [x1,y1], [x2,y2]]], fig.tri {A:[x,y], …} (y вверх) ---------- */
  function gridBounds(fig) {
    var xs = [], ys = [];
    (fig.vec || []).forEach(function (v) { xs.push(v[1][0], v[2][0]); ys.push(v[1][1], v[2][1]); });
    Object.keys(fig.tri || {}).forEach(function (k) { xs.push(fig.tri[k][0]); ys.push(fig.tri[k][1]); });
    if (fig.grid.axes) { xs.push(0); ys.push(0); }
    return { x0: Math.min.apply(0, xs) - 1, x1: Math.max.apply(0, xs) + 1, y0: Math.min.apply(0, ys) - 1, y1: Math.max.apply(0, ys) + 1 };
  }

  function drawGrid(ctx, fig, box) {
    var b = gridBounds(fig), nx = b.x1 - b.x0, ny = b.y1 - b.y0;
    var s = Math.min(box.w / nx, box.h / ny), ox = box.x + (box.w - nx * s) / 2, oy = box.y + (box.h - ny * s) / 2;
    function X(x) { return ox + (x - b.x0) * s; }
    function Y(y) { return oy + (b.y1 - y) * s; }
    function arrow(x1, y1, x2, y2, head) {
      var a = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(a - 0.4), y2 - head * Math.sin(a - 0.4));
      ctx.lineTo(x2 - head * Math.cos(a + 0.4), y2 - head * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
    }
    function vlabel(name, x, y) { /* буква со стрелкой сверху */
      ctx.fillText(name, x, y);
      var w = ctx.measureText(name).width, ay = y - 13;
      ctx.lineWidth = 1.3; arrow(x - w / 2 - 1, ay, x + w / 2 + 3, ay, 4);
    }

    ctx.save();
    ctx.strokeStyle = C.rule; ctx.lineWidth = 1;
    for (var gx = b.x0; gx <= b.x1; gx++) { ctx.beginPath(); ctx.moveTo(X(gx), Y(b.y0)); ctx.lineTo(X(gx), Y(b.y1)); ctx.stroke(); }
    for (var gy = b.y0; gy <= b.y1; gy++) { ctx.beginPath(); ctx.moveTo(X(b.x0), Y(gy)); ctx.lineTo(X(b.x1), Y(gy)); ctx.stroke(); }

    ctx.font = '14px ' + FONT_BODY; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (fig.grid.axes) {
      ctx.strokeStyle = C.muted; ctx.fillStyle = C.muted; ctx.lineWidth = 1.4;
      arrow(X(b.x0), Y(0), X(b.x1) + 8, Y(0), 7);
      arrow(X(0), Y(b.y0), X(0), Y(b.y1) - 8, 7);
      ctx.fillText('0', X(0) - 8, Y(0) + 10); ctx.fillText('1', X(1), Y(0) + 11); ctx.fillText('1', X(0) - 9, Y(1));
      ctx.font = 'italic 15px ' + FONT_BODY;
      ctx.fillText('x', X(b.x1) + 4, Y(0) + 13); ctx.fillText('y', X(0) + 11, Y(b.y1) - 4);
    }

    if (fig.tri) {
      var T = fig.tri, ks = Object.keys(T), cx = 0, cy = 0;
      ks.forEach(function (k) { cx += X(T[k][0]) / ks.length; cy += Y(T[k][1]) / ks.length; });
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath();
      ks.forEach(function (k, i) { ctx[i ? 'lineTo' : 'moveTo'](X(T[k][0]), Y(T[k][1])); }); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = C.ink; ctx.font = 'italic 18px ' + FONT_BODY;
      ks.forEach(function (k) {
        var px = X(T[k][0]), py = Y(T[k][1]), dx = px - cx, dy = py - cy, l = Math.hypot(dx, dy) || 1;
        ctx.fillText(k, px + dx / l * 14, py + dy / l * 14);
      });
    }

    ctx.strokeStyle = C.accent; ctx.fillStyle = C.accent;
    ctx.font = 'italic bold 18px ' + FONT_BODY;
    (fig.vec || []).forEach(function (v) {
      var x1 = X(v[1][0]), y1 = Y(v[1][1]), x2 = X(v[2][0]), y2 = Y(v[2][1]);
      ctx.lineWidth = 2.2; arrow(x1, y1, x2, y2, 11);
      var dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nxp = -dy / l, nyp = dx / l;
      if (nyp > 0) { nxp = -nxp; nyp = -nyp; } /* подпись — с верхней стороны стрелки */
      vlabel(v[0], (x1 + x2) / 2 + nxp * 16, (y1 + y2) / 2 + nyp * 16);
    });
    ctx.restore();
  }

  /* ---------- вектор в тексте: «a⃗», «AB⃗» (U+20D7 после обозначения) — стрелку рисуем сами, в шрифтах её нет ---------- */
  var VEC = /((?:[A-Z]{2}|[A-Za-z])⃗)/;
  function plain(s) { return String(s).replace(/⃗/g, ''); }
  function fillRich(ctx, s, x, y, fs) {
    String(s).split(VEC).forEach(function (part) {
      if (!part) return;
      var isVec = part.slice(-1) === '⃗', t = isVec ? part.slice(0, -1) : part, w = ctx.measureText(t).width;
      ctx.fillText(t, x, y);
      if (isVec) {
        var ay = y - fs * (/[A-Zbdfhklt]/.test(t) ? 0.2 : 0.06), x1 = x + 1, x2 = x + Math.max(w, fs * 0.5) - 1, h = fs * 0.16;
        ctx.save(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1, fs / 16);
        ctx.beginPath(); ctx.moveTo(x1, ay); ctx.lineTo(x2, ay); ctx.moveTo(x2 - h, ay - h * 0.6); ctx.lineTo(x2, ay); ctx.lineTo(x2 - h, ay + h * 0.6);
        ctx.stroke(); ctx.restore();
      }
      x += w;
    });
  }

  /* ---------- перенос строк ---------- */
  function wrap(ctx, text, maxW) {
    var lines = [];
    String(text).split('\n').forEach(function (par) {
      var words = par.split(' '), cur = '';
      words.forEach(function (w) {
        var t = cur ? cur + ' ' + w : w;
        if (ctx.measureText(plain(t)).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
      });
      lines.push(cur);
    });
    return lines;
  }

  var imgCache = {};
  function loadImg(src) {
    if (!imgCache[src]) imgCache[src] = new Promise(function (res) {
      var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src;
    });
    return imgCache[src];
  }

  /* Рендер условия. Возвращает Promise с высотой. */
  function renderTask(canvas, task, W) {
    var dpr = window.devicePixelRatio || 1, pad = W < 480 ? 16 : 26, fs = W < 480 ? 17 : 20, lh = Math.round(fs * 1.5);
    var scratchH = W < 480 ? 220 : 260;
    var meas = canvas.getContext('2d');
    meas.font = fs + 'px ' + FONT_BODY;

    return (task.img ? loadImg(task.img) : Promise.resolve(null)).then(function (im) {
      var lines = task.text ? wrap(meas, task.text, W - 2 * pad) : [];
      var textH = lines.length * lh;
      var figW = Math.min(W - 2 * pad, 440), figH = task.fig ? Math.round(figW * 0.6) : 0;
      if (task.fig && task.fig.grid) {
        var gb = gridBounds(task.fig);
        figH = Math.round(Math.min(figW * (gb.y1 - gb.y0) / (gb.x1 - gb.x0), 400) + 16);
      }
      var imH = im ? Math.round(Math.min(W - 2 * pad, im.width) * im.height / im.width) : 0;
      var H = pad + 22 + textH + (imH ? imH + 14 : 0) + (figH ? figH + 10 : 0) + 18 + scratchH;

      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = C.sheet; ctx.fillRect(0, 0, W, H);

      var y = pad;
      ctx.fillStyle = C.muted; ctx.font = '500 12px "JetBrains Mono", Menlo, monospace'; ctx.textBaseline = 'top';
      ctx.fillText(('ЗАДАНИЕ №' + task.n + ' · ' + task.id).toUpperCase(), pad, y);
      y += 22;

      ctx.fillStyle = C.ink; ctx.font = fs + 'px ' + FONT_BODY; ctx.textBaseline = 'top';
      lines.forEach(function (ln) { fillRich(ctx, ln, pad, y + (lh - fs) / 2, fs); y += lh; });

      if (im) {
        var iw = Math.min(W - 2 * pad, im.width);
        ctx.fillStyle = '#fff'; ctx.fillRect(pad, y + 6, iw, imH);
        ctx.drawImage(im, pad, y + 6, iw, imH); y += imH + 14;
      }
      if (task.fig) {
        (task.fig.grid ? drawGrid : drawFigure)(ctx, task.fig, { x: (W - figW) / 2, y: y + 6, w: figW, h: figH });
        y += figH + 10;
      }

      /* поле для черновика — клетка */
      y += 10;
      ctx.strokeStyle = C.rule; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.muted; ctx.font = '500 11px "JetBrains Mono", Menlo, monospace';
      ctx.fillText('ЧЕРНОВИК', pad, y + 8);
      ctx.strokeStyle = C.grid;
      for (var gx = pad; gx <= W - pad; gx += 20) { ctx.beginPath(); ctx.moveTo(gx, y + 26); ctx.lineTo(gx, H - 8); ctx.stroke(); }
      for (var gy = y + 26; gy <= H - 8; gy += 20) { ctx.beginPath(); ctx.moveTo(pad, gy); ctx.lineTo(W - pad, gy); ctx.stroke(); }
      return H;
    });
  }

  /* ---------- слой рисования ---------- */
  function Board(canvas) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.strokes = []; this.tool = 'pen'; this.color = '#FFD166'; this.W = 1; this.H = 1;
    var self = this, cur = null;
    function pos(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / self.W, (e.clientY - r.top) / self.W]; }
    canvas.addEventListener('pointerdown', function (e) {
      if (self.tool === 'hand') return;
      e.preventDefault(); canvas.setPointerCapture(e.pointerId);
      cur = { tool: self.tool, color: self.color, pts: [pos(e)] }; self.strokes.push(cur); self.redraw();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!cur) return; e.preventDefault();
      var list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      list.forEach(function (ev) { cur.pts.push(pos(ev)); });
      self.redraw();
    });
    function end() { cur = null; }
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  }
  Board.prototype.resize = function (W, H) {
    var dpr = window.devicePixelRatio || 1;
    this.W = W; this.H = H;
    this.c.width = Math.round(W * dpr); this.c.height = Math.round(H * dpr);
    this.c.style.width = W + 'px'; this.c.style.height = H + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.redraw();
  };
  Board.prototype.setTool = function (t) {
    this.tool = t;
    this.c.style.touchAction = t === 'hand' ? 'auto' : 'none';
    this.c.style.pointerEvents = t === 'hand' ? 'none' : 'auto';
    this.c.style.cursor = t === 'eraser' ? 'cell' : 'crosshair';
  };
  Board.prototype.redraw = function () {
    var ctx = this.ctx, W = this.W;
    ctx.clearRect(0, 0, W, this.H);
    this.strokes.forEach(function (s) {
      ctx.save();
      ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = s.color; ctx.fillStyle = s.color;
      ctx.lineWidth = s.tool === 'eraser' ? 26 : 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (s.pts.length === 1) { ctx.beginPath(); ctx.arc(s.pts[0][0] * W, s.pts[0][1] * W, ctx.lineWidth / 2, 0, 7); ctx.fill(); }
      else {
        ctx.beginPath(); ctx.moveTo(s.pts[0][0] * W, s.pts[0][1] * W);
        for (var i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i][0] * W, s.pts[i][1] * W);
        ctx.stroke();
      }
      ctx.restore();
    });
  };
  Board.prototype.undo = function () { this.strokes.pop(); this.redraw(); };
  Board.prototype.clear = function () { this.strokes = []; this.redraw(); };

  /* ---------- проверка ответа ---------- */
  function norm(s) {
    return String(s).trim().replace(/\s+/g, '').replace(/,/g, '.').replace(/[−–—]/g, '-').toLowerCase();
  }
  function checkAnswer(input, ans) {
    var list = Array.isArray(ans) ? ans : [ans], a = norm(input);
    if (!a) return false;
    return list.some(function (x) {
      var b = norm(x), na = Number(a), nb = Number(b);
      if (!isNaN(na) && !isNaN(nb) && /^-?\d*\.?\d+$/.test(a)) return Math.abs(na - nb) < 1e-9;
      return a === b;
    });
  }

  EGE.trainer = { renderTask: renderTask, Board: Board, checkAnswer: checkAnswer, resolvePoints: resolvePoints };
})();
