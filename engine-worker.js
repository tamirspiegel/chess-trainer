importScripts('chess.bundle.js', 'engine-core.js');
self.onmessage = function (e) {
  var d = e.data;
  try {
    var c = new ChessLib.Chess(d.fen);
    var r = d.mode === 'best' ? Engine.bestMove(c, 4, 2500) : Engine.pickMove(c, d.level);
    self.postMessage({ id: d.id, move: r ? r.uci : null, score: r ? r.score : 0 });
  } catch (err) { self.postMessage({ id: d.id, error: String(err) }); }
};
