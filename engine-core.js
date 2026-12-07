// Small alpha-beta chess engine on top of chess.js internals (pinned 1.4.0).
(function (root) {
  var VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  var CENTER = [0,0,5,10,10,5,0,0];
  function pst(type, color, sq) {
    var r = sq >> 4, f = sq & 7; // r=0 is rank 8
    var rank = color === 'w' ? 7 - r : r; // 0..7 progress from own side
    var bonus = 0;
    if (type === 'p') bonus = rank * 6 + (CENTER[f] - 5) + (CENTER[f] > 0 && rank >= 3 ? 6 : 0);
    else if (type === 'n' || type === 'b') bonus = CENTER[f] + CENTER[rank] - 10 + (rank === 0 ? -8 : 0);
    else if (type === 'r') bonus = rank === 6 ? 15 : 0;
    else if (type === 'q') bonus = (CENTER[f] + CENTER[rank]) / 3;
    else if (type === 'k') bonus = rank === 0 ? 10 : -rank * 8;
    return bonus;
  }
  function evaluate(c) {
    var s = 0, b = c._board, mat = 0;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p) continue;
      var v = VAL[p.type] + pst(p.type, p.color, sq);
      mat += VAL[p.type];
      s += p.color === 'w' ? v : -v;
    }
    return s;
  }
  function legalMoves(c) {
    var ms = c._moves({ legal: false }), out = [], us = c._turn;
    for (var i = 0; i < ms.length; i++) {
      c._makeMove(ms[i]);
      if (!c._isKingAttacked(us)) out.push(ms[i]);
      c._undoMove();
    }
    return out;
  }
  function order(ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      m._s = (m.captured ? 10 * VAL[m.captured] - VAL[m.piece] / 10 + 1000 : 0) + (m.promotion ? 800 : 0);
    }
    ms.sort(function (a, b) { return b._s - a._s; });
    return ms;
  }
  var nodes, deadline, stop;
  function tick() {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) stop = true;
  }
  function quiesce(c, alpha, beta, ply, qd) {
    tick(); if (stop) return 0;
    var stand = evaluate(c); if (c._turn === 'b') stand = -stand;
    if (qd <= 0) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    var us = c._turn, ms = c._moves({ legal: false }), caps = [];
    for (var i = 0; i < ms.length; i++) if (ms[i].captured || ms[i].promotion) caps.push(ms[i]);
    order(caps);
    for (var j = 0; j < caps.length; j++) {
      c._makeMove(caps[j]);
      if (c._isKingAttacked(us)) { c._undoMove(); continue; }
      var sc = -quiesce(c, -beta, -alpha, ply + 1, qd - 1);
      c._undoMove();
      if (stop) return 0;
      if (sc >= beta) return sc;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  function search(c, depth, alpha, beta, ply) {
    tick(); if (stop) return 0;
    if (depth <= 0) { if (c._isKingAttacked(c._turn)) depth = 1; else return quiesce(c, alpha, beta, ply, 4); }
    var ms = order(legalMoves(c));
    if (!ms.length) return c._isKingAttacked(c._turn) ? -100000 + ply : 0;
    var best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      c._makeMove(ms[i]);
      var sc = -search(c, depth - 1, -beta, -alpha, ply + 1);
      c._undoMove();
      if (stop) return 0;
      if (sc > best) best = sc;
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) break;
    }
    return best;
  }
  function uci(m, c) {
    var f = 'abcdefgh';
    var s = function (x) { return f[x & 7] + (8 - (x >> 4)); };
    return s(m.from) + s(m.to) + (m.promotion || '');
  }
  // returns {scored:[{uci,score}], depth}
  function rootSearch(c, maxDepth, timeMs) {
    var ms = order(legalMoves(c));
    if (!ms.length) return { scored: [], depth: 0 };
    var result = ms.map(function (m) { return { m: m, score: 0 }; });
    var doneDepth = 0;
    nodes = 0; stop = false; deadline = Date.now() + (timeMs || 1e9);
    for (var d = 1; d <= maxDepth; d++) {
      var cur = [], aborted = false;
      for (var i = 0; i < result.length; i++) {
        c._makeMove(result[i].m);
        var sc = -search(c, d - 1, -Infinity, Infinity, 1);
        c._undoMove();
        if (stop) { aborted = true; break; }
        cur.push({ m: result[i].m, score: sc });
      }
      if (aborted) break;
      cur.sort(function (a, b) { return b.score - a.score; });
      result = cur; doneDepth = d;
      if (Math.abs(cur[0].score) > 90000) break;
    }
    return { scored: result.map(function (r) { return { uci: uci(r.m, c), score: r.score, m: r.m }; }), depth: doneDepth };
  }
  var LEVELS = {
    1: { depth: 1, time: 500, noise: 220 },
    2: { depth: 2, time: 1000, noise: 80 },
    3: { depth: 3, time: 1500, noise: 25 },
    4: { depth: 5, time: 2500, noise: 0 }
  };
  function pickMove(c, level) {
    var L = LEVELS[level] || LEVELS[2];
    var r = rootSearch(c, L.depth, L.time);
    if (!r.scored.length) return null;
    var top = r.scored[0].score;
    var pool = r.scored.filter(function (x) { return x.score >= top - L.noise; });
    // never throw away a forced mate
    if (top > 90000) pool = [r.scored[0]];
    var pick = pool[Math.floor(Math.random() * pool.length)];
    return { uci: pick.uci, score: pick.score, depth: r.depth };
  }
  function bestMove(c, depth, timeMs) {
    var r = rootSearch(c, depth, timeMs);
    return r.scored.length ? { uci: r.scored[0].uci, score: r.scored[0].score, depth: r.depth } : null;
  }
  function rank(c, depth) { var r = rootSearch(c, depth, 1e9); return r.scored.map(function (x) { return { uci: x.uci, score: x.score }; }); }
  root.Engine = { pickMove: pickMove, bestMove: bestMove, rank: rank, legalMoves: legalMoves, evaluate: evaluate, LEVELS: LEVELS };
})(typeof self !== 'undefined' ? self : this);
