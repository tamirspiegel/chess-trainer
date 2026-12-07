(function(){
'use strict';
var Chess=ChessLib.Chess;
var KEY='chess-progress-v1';
var P=load();
function load(){try{var p=JSON.parse(localStorage.getItem(KEY));if(p)return p;}catch(e){}return {lessons:{},puzzles:{},games:{w:0,l:0,d:0},days:[],game:null,level:2,color:'r'};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(P));}catch(e){}}
function today(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function touch(){var t=today();if(P.days.indexOf(t)<0){P.days.push(t);P.days=P.days.slice(-400);}save();}
function streak(){var n=0,d=new Date();for(;;){var k=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();if(P.days.indexOf(k)>=0)n++;else if(n>0||d.toDateString()!==new Date().toDateString())break;d.setDate(d.getDate()-1);}return n;}
var $=function(s,r){return (r||document).querySelector(s);};
var app=$('#app');
var GL={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
var FILES='abcdefgh';
function h(s){return s;}

// ---------- Board ----------
function Board(el,onTap){
  this.el=el;this.flip=false;this.chess=new Chess();this.sel=null;this.tg=[];this.last=[];this.hl=[];this.onTap=onTap;this.locked=false;
  var self=this;
  el.addEventListener('click',function(e){var s=e.target.closest('.sq');if(s&&!self.locked)self.onTap(s.dataset.s);});
  this.size();
}
Board.prototype.size=function(){var w=Math.min(window.innerWidth-24,500);this.el.style.setProperty('--bs',w+'px');};
Board.prototype.render=function(){
  var c=this.chess,html='',k=null;
  if(c.inCheck()){var b=c.board();for(var r=0;r<8;r++)for(var f=0;f<8;f++){var p=b[r][f];if(p&&p.type==='k'&&p.color===c.turn())k=FILES[f]+(8-r);}}
  for(var i=0;i<64;i++){
    var row=this.flip?7-(i>>3):(i>>3),col=this.flip?7-(i&7):(i&7);
    var sq=FILES[col]+(8-row),p=c.get(sq);
    var cl='sq '+(((row+col)%2===0)?'l':'d');
    if(this.last.indexOf(sq)>=0)cl+=' last';
    if(this.hl.indexOf(sq)>=0)cl+=' hl';
    if(this.sel===sq)cl+=' sel';
    if(k===sq)cl+=' chk';
    if(this.tg.indexOf(sq)>=0)cl+=' tg'+(p?' cap':'');
    html+='<div class="'+cl+'" data-s="'+sq+'">';
    if((i&7)===0)html+='<span class="co r">'+(8-row)+'</span>';
    if((i>>3)===7)html+='<span class="co f">'+FILES[col]+'</span>';
    if(p)html+='<span class="pc '+p.color+'">'+GL[p.type]+'\uFE0E</span>';
    html+='</div>';
  }
  this.el.innerHTML=html;
};
Board.prototype.select=function(sq){
  this.sel=sq;this.tg=[];
  if(sq){var ms=this.chess.moves({square:sq,verbose:true});this.tg=ms.map(function(m){return m.to;});}
  this.render();
};
Board.prototype.shake=function(){var e=this.el;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');};
// tap handling shared: returns {from,to} when a legal move is chosen
Board.prototype.tap=function(sq,color){
  var p=this.chess.get(sq);
  if(this.sel&&this.tg.indexOf(sq)>=0){var m={from:this.sel,to:sq};this.sel=null;this.tg=[];return m;}
  if(p&&p.color===color&&(this.chess.turn()===color)){this.select(sq===this.sel?null:sq);}
  else this.select(null);
  return null;
};
function doMove(chess,m){return chess.move({from:m.from,to:m.to,promotion:'q'});}
window.addEventListener('resize',function(){if(cur&&cur.board){cur.board.size();}});

// ---------- Views ----------
var cur=null,view='home';
function setView(v,arg){
  cur={};view=v;
  var base=v.split(':')[0];
  document.querySelectorAll('#nav button').forEach(function(b){b.classList.toggle('on',b.dataset.v===base||(base==='lesson'&&b.dataset.v==='lessons'));});
  window.scrollTo(0,0);
  ({home:vHome,lessons:vLessons,lesson:vLesson,puzzles:vPuzzles,play:vPlay})[v](arg);
}
document.querySelectorAll('#nav button').forEach(function(b){b.onclick=function(){setView(b.dataset.v);};});

function nextLesson(){for(var i=0;i<LESSONS.length;i++)if(!P.lessons[LESSONS[i].id])return LESSONS[i];return null;}
function solvedCount(){return Object.keys(P.puzzles).filter(function(k){return P.puzzles[k].solved;}).length;}
function nextPuzzle(theme){var l=PUZZLES.filter(function(p){return(!theme||p.theme===theme)&&!(P.puzzles[p.id]&&P.puzzles[p.id].solved);});return l[0]||null;}

function vHome(){
  var dl=Object.keys(P.lessons).length,nl=LESSONS.length,sp=solvedCount(),np=PUZZLES.length,g=P.games;
  var nx=nextLesson(),npz=nextPuzzle();
  var standalone=window.navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  app.innerHTML='<h1>שלום תמיר ♟</h1><p class="muted">ללמוד שחמט צעד אחר צעד: שיעורים, תרגילים ומשחק מול המחשב.</p>'+
  '<div class="stats"><div class="stat"><b>'+dl+'/'+nl+'</b>שיעורים<div class="bar"><i style="width:'+(100*dl/nl)+'%"></i></div></div>'+
  '<div class="stat"><b>'+sp+'/'+np+'</b>תרגילים<div class="bar"><i style="width:'+(100*sp/np)+'%"></i></div></div>'+
  '<div class="stat"><b>'+g.w+' / '+g.d+' / '+g.l+'</b>ניצחונות / תיקו / הפסדים</div>'+
  '<div class="stat"><b>'+streak()+' 🔥</b>ימים ברצף</div></div>'+
  '<h2>המשך מכאן</h2>'+
  (nx?'<button class="b pri" style="width:100%;margin:6px 0" id="hl">שיעור הבא: '+nx.title+'</button>':'<div class="card">סיימת את כל השיעורים. כל הכבוד!</div>')+
  (npz?'<button class="b" style="width:100%;margin:6px 0" id="hp">תרגיל הבא</button>':'')+
  '<button class="b" style="width:100%;margin:6px 0" id="hg">'+(P.game&&P.game.moves.length?'המשך משחק':'משחק חדש מול המחשב')+'</button>'+
  (standalone?'':'<div class="card muted">להתקנה על מסך הבית באייפון: פתח את האתר ב-Safari, לחץ על כפתור השיתוף ובחר "הוסף למסך הבית".</div>')+
  '<p class="muted" style="text-align:center">ההתקדמות נשמרת במכשיר הזה בלבד. האפליקציה עובדת גם בלי אינטרנט.</p>';
  var a=$('#hl');if(a)a.onclick=function(){setView('lesson',nx.id);};
  a=$('#hp');if(a)a.onclick=function(){setView('puzzles');};
  $('#hg').onclick=function(){setView('play');};
}

function vLessons(){
  var html='<h1>שיעורים</h1><div class="list">';
  LESSONS.forEach(function(L){html+='<button class="item" data-id="'+L.id+'"><span class="ic">'+L.icon+'</span><span class="tt">'+L.title+'<div class="muted">'+L.steps.length+' שלבים</div></span><span class="st">'+(P.lessons[L.id]?'✅':'')+'</span></button>';});
  app.innerHTML=html+'</div>';
  app.querySelectorAll('.item').forEach(function(b){b.onclick=function(){setView('lesson',b.dataset.id);};});
}

function vLesson(id){
  var L=LESSONS.filter(function(x){return x.id===id;})[0];var idx=0;
  app.innerHTML='<div class="top"><button class="back" id="bk">‹ לשיעורים</button><span class="muted" id="pg"></span></div><h1>'+L.title+'</h1><div id="bd" class="board"></div><div class="msg" id="ms"></div><div class="row"><button class="b" id="pv">הקודם</button><button class="b pri" id="nx">הבא</button></div>';
  var bd=new Board($('#bd'),ontap);cur.board=bd;var done=false,step;
  $('#bk').onclick=function(){setView('lessons');};
  function show(){
    step=L.steps[idx];done=!step.goal;
    bd.chess=new Chess(step.fen);bd.sel=null;bd.tg=[];bd.last=[];bd.hl=[];bd.locked=!step.goal;bd.render();
    $('#pg').textContent='שלב '+(idx+1)+' מתוך '+L.steps.length;
    var m=$('#ms');m.className='msg';m.textContent=step.t;
    $('#nx').disabled=!done;$('#pv').disabled=idx===0;
    $('#nx').textContent=idx===L.steps.length-1?'סיום שיעור':'הבא';
  }
  function ontap(sq){
    var color=bd.chess.turn();var mv=bd.tap(sq,color);if(!mv)return;
    var g=step.goal,ok=false,u=mv.from+mv.to;
    if(g.moves)ok=g.moves.indexOf(u)>=0;
    else if(g.mate){var t=new Chess(bd.chess.fen());doMove(t,mv);ok=t.isCheckmate();}
    else ok=g.from===mv.from&&g.to.indexOf(mv.to)>=0;
    if(ok){doMove(bd.chess,mv);bd.last=[mv.from,mv.to];bd.render();bd.locked=true;done=true;
      var m=$('#ms');m.className='msg ok';m.textContent='✅ '+(step.ok||'נכון!');$('#nx').disabled=false;}
    else{bd.shake();bd.render();var m2=$('#ms');m2.className='msg bad';m2.textContent='לא בדיוק. נסה שוב. '+step.t;}
  }
  $('#nx').onclick=function(){
    if(idx<L.steps.length-1){idx++;show();}
    else{P.lessons[L.id]=true;touch();
      var n=nextLesson();
      app.innerHTML='<h1>🎉 סיימת: '+L.title+'</h1><p>השיעור נשמר בהתקדמות שלך.</p>'+(n?'<button class="b pri" style="width:100%;margin:6px 0" id="n1">לשיעור הבא: '+n.title+'</button>':'')+'<button class="b" style="width:100%;margin:6px 0" id="n2">לרשימת השיעורים</button><button class="b" style="width:100%;margin:6px 0" id="n3">לתרגילים</button>';
      if(n)$('#n1').onclick=function(){setView('lesson',n.id);};
      $('#n2').onclick=function(){setView('lessons');};$('#n3').onclick=function(){setView('puzzles');};}
  };
  $('#pv').onclick=function(){if(idx>0){idx--;show();}};
  show();
}

var THEMES={all:'הכל',mate1:'מט במהלך',mate2:'מט בשני מהלכים',fork:'מזלג',skewer:'שיפוד',pin:'נעיצה'};
var THEME_Q={mate1:'לבן לוקח: מצא מט במהלך אחד.',mate2:'לבן לוקח: מצא מט בשני מהלכים. המהלך הראשון הוא המפתח.',fork:'לבן לוקח: מצא מזלג עם הפרש שמרוויח כלי.',skewer:'לבן לוקח: מצא שיפוד שמרוויח כלי.',pin:'לבן לוקח: נצל את הנעיצה כדי לרווח כלי.'};
var THEME_HINT={mate1:'חפש שח שאין ממנו מילוט: המלך השחור חסום או מוקף.',mate2:'חפש מהלך שמגביל את המלך השחור, גם אם הוא לא שח.',fork:'הפרש יכול לאיים על שני כלים יחד, כולל המלך.',skewer:'תן שח כך שהמלך חייב לזוז וחושף כלי שמאחוריו.',pin:'התקוף את הכלי שלא יכול לזוז.'};
var pfilter='all';
function vPuzzles(){
  var list=PUZZLES.filter(function(p){return pfilter==='all'||p.theme===pfilter;});
  var first=list.filter(function(p){return !(P.puzzles[p.id]&&P.puzzles[p.id].solved);})[0];
  var html='<h1>תרגילים</h1><div class="row" style="margin-bottom:8px">';
  Object.keys(THEMES).forEach(function(k){html+='<button class="chip'+(pfilter===k?' on':'')+'" data-k="'+k+'">'+THEMES[k]+'</button>';});
  html+='</div><div class="card">נפתרו '+list.filter(function(p){return P.puzzles[p.id]&&P.puzzles[p.id].solved;}).length+' מתוך '+list.length+'</div>';
  html+=first?'<button class="b pri" style="width:100%;margin:6px 0" id="go">התחל את התרגיל הבא</button>':'<div class="card">פתרת את כולם בקטגוריה הזו!</div>';
  html+='<div class="list">';
  list.forEach(function(p,i){var s=P.puzzles[p.id]&&P.puzzles[p.id].solved;html+='<button class="item" data-id="'+p.id+'"><span class="ic">'+(s?'✅':'🧩')+'</span><span class="tt">'+THEMES[p.theme]+' '+(i+1)+'</span></button>';});
  app.innerHTML=html+'</div>';
  app.querySelectorAll('.chip').forEach(function(b){b.onclick=function(){pfilter=b.dataset.k;vPuzzles();};});
  if(first)$('#go').onclick=function(){runPuzzle(first.id);};
  app.querySelectorAll('.item').forEach(function(b){b.onclick=function(){runPuzzle(b.dataset.id);};});
}
function uci4(m){return m.from+m.to;}
function runPuzzle(id){
  var pz=PUZZLES.filter(function(p){return p.id===id;})[0];
  cur={};
  app.innerHTML='<div class="top"><button class="back" id="bk">‹ לתרגילים</button><span class="muted">'+THEMES[pz.theme]+'</span></div><div id="bd" class="board"></div><div class="msg" id="ms"></div><div class="row"><button class="b" id="hint">רמז</button><button class="b" id="sol">הצג פתרון</button><button class="b pri" id="nx" style="display:none">הבא</button></div>';
  $('#bk').onclick=function(){vPuzzles();};
  var bd=new Board($('#bd'),ontap);cur.board=bd;bd.chess=new Chess(pz.fen);bd.render();
  var stage=0,busy=false,fin=false,hintLvl=0;
  var ms=$('#ms');function say(t,c){ms.className='msg '+(c||'');ms.textContent=t;}
  say(THEME_Q[pz.theme]);
  P.puzzles[id]=P.puzzles[id]||{solved:false,fails:0};
  function accepts(m,t){
    var u=uci4(m);
    if(stage===0){
      if(pz.accept.some(function(a){return a.slice(0,4)===u;}))return true;
      if(pz.theme==='mate1'){var c=new Chess(bd.chess.fen());doMove(c,m);return c.isCheckmate();}
      return false;
    }
    if(pz.theme==='mate2'){var c2=new Chess(bd.chess.fen());doMove(c2,m);return c2.isCheckmate();}
    return pz.accept2.some(function(a){return a.slice(0,4)===u;});
  }
  function solved(msg){fin=true;bd.locked=true;if(!P.puzzles[id].solved){P.puzzles[id].solved=true;}touch();say('✅ '+msg,'ok');$('#nx').style.display='';$('#hint').style.display='none';$('#sol').style.display='none';}
  function ontap(sq){
    if(busy||fin)return;
    var mv=bd.tap(sq,'w');if(!mv)return;
    if(!accepts(mv)){bd.shake();bd.select(null);P.puzzles[id].fails++;save();say('לא זה. נסה מהלך אחר, או לחץ על רמז.','bad');return;}
    var u4=uci4(mv);doMove(bd.chess,mv);bd.last=[mv.from,mv.to];bd.render();
    if(stage===0){
      if(pz.theme==='mate1'){solved('מט! כל הכבוד.');return;}
      var rep=pz.theme==='mate2'?(pz.replies[pz.accept.filter(function(a){return a.slice(0,4)===u4;})[0]]||null):pz.line[1];
      if(!rep){var rk=Engine.bestMove(bd.chess,2,800);rep=rk&&rk.uci;}
      stage=1;busy=true;say('נכון! עכשיו היריב עונה...','ok');
      setTimeout(function(){
        if(rep){bd.chess.move({from:rep.slice(0,2),to:rep.slice(2,4),promotion:rep[4]||'q'});bd.last=[rep.slice(0,2),rep.slice(2,4)];}
        bd.render();busy=false;hintLvl=0;
        say(pz.theme==='mate2'?'עכשיו תן מט.':'עכשיו נצל את המצב: מצא את המהלך הבא שמרוויח כלי.','ok');
      },700);
    }else{
      solved(pz.theme==='mate2'?'מט בשני מהלכים! מעולה.':'מצוין! זכית בכלי. ההפרש בחומר: בערך '+pz.gain+' נקודות.');
    }
  }
  function target(){
    var c=bd.chess,opts=[];
    if(stage===0)opts=pz.accept.slice();
    else if(pz.theme==='mate2'){c.moves({verbose:true}).forEach(function(m){var t=new Chess(c.fen());doMove(t,m);if(t.isCheckmate())opts.push(m.from+m.to);});}
    else opts=pz.accept2.slice();
    return opts[0];
  }
  $('#hint').onclick=function(){if(fin||busy)return;var t=target();if(!t)return;
    if(hintLvl===0){say('רמז: '+THEME_HINT[pz.theme]);hintLvl=1;}
    else{bd.hl=[t.slice(0,2)];bd.render();say('רמז: הזז את הכלי המסומן.');}};
  $('#sol').onclick=function(){if(fin||busy)return;var t=target();if(!t)return;bd.hl=[t.slice(0,2),t.slice(2,4)];bd.render();say('הפתרון מסומן על הלוח: מ-'+t.slice(0,2)+' ל-'+t.slice(2,4)+'. נסה לבצע אותו.');};
  $('#nx').onclick=function(){var n=nextPuzzle(pfilter==='all'?null:pfilter)||nextPuzzle();if(n)runPuzzle(n.id);else vPuzzles();};
}

// ---------- Play ----------
var LEVELNAMES={1:'מתחיל',2:'בסיסי',3:'בינוני',4:'מתקדם'};
var worker=null,wid=0,wcb={};
function getWorker(){if(worker!==null)return worker;try{worker=new Worker('engine-worker.js');worker.onmessage=function(e){var cb=wcb[e.data.id];if(cb){delete wcb[e.data.id];cb(e.data);}};worker.onerror=function(){worker=false;};}catch(e){worker=false;}return worker;}
function askEngine(fen,level,mode,cb){
  var w=getWorker();
  if(w){var id=++wid;wcb[id]=cb;w.postMessage({id:id,fen:fen,level:level,mode:mode});
    setTimeout(function(){if(wcb[id]){delete wcb[id];worker=false;inline();}},9000);}
  else inline();
  function inline(){setTimeout(function(){var c=new Chess(fen);var r=mode==='best'?Engine.bestMove(c,3,1500):Engine.pickMove(c,level);cb({move:r?r.uci:null});},30);}
}
function vPlay(){
  if(P.game&&P.game.moves.length&&!P.game.over){runGame();return;}
  app.innerHTML='<h1>משחק מול המחשב</h1><div class="card"><b>הצבע שלך</b><div class="row" style="margin-top:8px" id="cs"></div></div><div class="card"><b>רמת קושי</b><div class="row" style="margin-top:8px" id="ls"></div><p class="muted" id="ld"></p></div><button class="b pri" style="width:100%" id="st">התחל משחק</button>';
  var cs=[['w','לבן'],['b','שחור'],['r','אקראי']];
  function draw(){
    $('#cs').innerHTML=cs.map(function(c){return '<button class="chip'+(P.color===c[0]?' on':'')+'" data-c="'+c[0]+'">'+c[1]+'</button>';}).join('');
    $('#ls').innerHTML=[1,2,3,4].map(function(l){return '<button class="chip'+(P.level===l?' on':'')+'" data-l="'+l+'">'+l+' '+LEVELNAMES[l]+'</button>';}).join('');
    $('#ld').textContent={1:'המחשב עושה גם טעויות. מתאים למי שרק התחיל.',2:'המחשב מחשב מהלך או שניים קדימה.',3:'המחשב מחשב כמה מהלכים קדימה ופחות טועה.',4:'הכי חזק שיש כאן. תיקח את הזמן.'}[P.level];
    app.querySelectorAll('[data-c]').forEach(function(b){b.onclick=function(){P.color=b.dataset.c;save();draw();};});
    app.querySelectorAll('[data-l]').forEach(function(b){b.onclick=function(){P.level=+b.dataset.l;save();draw();};});
  }
  draw();
  $('#st').onclick=function(){var col=P.color==='r'?(Math.random()<.5?'w':'b'):P.color;P.game={moves:[],color:col,level:P.level,over:false};save();runGame();};
}
function runGame(){
  var G=P.game;cur={};
  app.innerHTML='<div class="top"><span class="muted">רמה: '+LEVELNAMES[G.level]+' · אתה '+(G.color==='w'?'לבן':'שחור')+'</span></div><div id="bd" class="board"></div><div class="msg" id="ms"></div><div class="row"><button class="b" id="un">בטל מהלך</button><button class="b" id="hi">רמז</button><button class="b" id="rs">סיים משחק</button></div>';
  var bd=new Board($('#bd'),ontap);cur.board=bd;bd.flip=G.color==='b';
  var chess=new Chess();bd.chess=chess;
  G.moves.forEach(function(u){chess.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});});
  var thinking=false,over=false;
  function lastMv(){var h=chess.history({verbose:true});var l=h[h.length-1];bd.last=l?[l.from,l.to]:[];}
  function status(){
    var m=$('#ms');m.className='msg';
    if(chess.isCheckmate()){end(chess.turn()===G.color?'l':'w');return true;}
    if(chess.isStalemate()||chess.isDraw()){end('d');return true;}
    m.textContent=(chess.turn()===G.color?'תורך.':'המחשב חושב...')+(chess.inCheck()?' שח!':'');return false;
  }
  function end(r){
    over=true;G.over=true;if(!G.counted){G.counted=true;P.games[r]++;}touch();bd.locked=true;
    var t=r==='w'?'🎉 ניצחת במט! כל הכבוד.':r==='l'?'המחשב ניצח במט. נסה שוב, כל משחק מלמד משהו.':'תיקו.';
    var m=$('#ms');m.className='msg '+(r==='w'?'ok':'');m.innerHTML=t+'<div class="row" style="margin-top:10px"><button class="b pri" id="ng">משחק חדש</button></div>';
    $('#ng').onclick=function(){P.game=null;save();vPlay();};
  }
  function refresh(){lastMv();bd.render();}
  function compMove(){
    if(over)return;thinking=true;bd.locked=true;
    askEngine(chess.fen(),G.level,'play',function(r){
      thinking=false;bd.locked=false;
      if(r&&r.move){var u=r.move;chess.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});G.moves.push(u);save();}
      refresh();status();
    });
  }
  function ontap(sq){
    if(thinking||over||chess.turn()!==G.color)return;
    var mv=bd.tap(sq,G.color);if(!mv)return;
    var res=doMove(chess,mv);G.moves.push(res.from+res.to+(res.promotion||''));save();bd.hl=[];refresh();
    if(!status())compMove();
  }
  $('#un').onclick=function(){
    if(thinking||over)return;var n=chess.turn()===G.color?2:1;
    for(var i=0;i<n&&G.moves.length;i++){chess.undo();G.moves.pop();}
    save();bd.hl=[];refresh();status();
  };
  $('#hi').onclick=function(){
    if(thinking||over||chess.turn()!==G.color)return;
    var m=$('#ms');m.textContent='בודק רמז...';
    askEngine(chess.fen(),3,'best',function(r){if(r&&r.move){bd.hl=[r.move.slice(0,2),r.move.slice(2,4)];bd.render();m.textContent='רמז: שקול את המהלך המסומן.';}});
  };
  $('#rs').onclick=function(){
    if(over){P.game=null;save();vPlay();return;}
    if(confirm('לסיים את המשחק? זה ייחשב כהפסד.')){end('l');}
  };
  refresh();
  if(!status()&&chess.turn()!==G.color)compMove();
}

setView('home');
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});}
})();
