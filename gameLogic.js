'use strict';

// ─── Card definitions ────────────────────────────────────────────────────────

const CARDS = [
  { id:'shav', name:'The Shav', isTX:false, isDoubles:false,
    serve:{acc:85,pwr:100,spin:3}, rally:{acc:90,pwr:90,spin:3},
    abt:'Immune to adverse effects from opposing card abilities.',
    ab:(G,w)=>{ G.fl[w].immuneAb=true; } },
  { id:'cameraman', name:'Cameraman', isTX:false, isDoubles:false,
    serve:{acc:85,pwr:95,spin:3}, rally:{acc:90,pwr:85,spin:2},
    abt:'Mahadevan: +20% Accuracy after game 3.',
    ab:(G,w)=>{ if(G.gp>=3) G.am[w]+=20; } },
  { id:'anomali', name:'The Anomali', isTX:false, isDoubles:false,
    serve:{acc:65,pwr:95,spin:2}, rally:{acc:75,pwr:85,spin:2},
    abt:"It's my Thyme: +10 Power after game 1.",
    ab:(G,w)=>{ if(G.gp>=1) G.pm[w]+=10; } },
  { id:'glasscannon', name:'The Glass Cannon', isTX:false, isDoubles:false,
    serve:{acc:50,pwr:110,spin:1}, rally:{acc:70,pwr:95,spin:1},
    abt:'Fragility: Coin flip each point — tails = discard & lose game.',
    ab:(G,w)=>{ G.fl[w].gc=true; } },
  { id:'gunnslinga', name:'Gunnslinga', isTX:false, isDoubles:false,
    serve:{acc:70,pwr:70,spin:2}, rally:{acc:85,pwr:55,spin:0},
    abt:'Yap: Enrages opponent.',
    ab:(G,w)=>{ addCond(G,1-w,'Enraged'); } },
  { id:'picasso', name:'Picasso', isTX:false, isDoubles:false,
    serve:{acc:70,pwr:70,spin:1}, rally:{acc:75,pwr:75,spin:2},
    abt:'Fancy Footwork: Accuracy cannot be lowered.',
    ab:(G,w)=>{ G.fl[w].accImm=true; } },
  { id:'machine', name:'The Machine', isTX:false, isDoubles:false,
    serve:{acc:90,pwr:60,spin:1}, rally:{acc:95,pwr:60,spin:1},
    abt:'Doubled Up: +10 Power in Doubles.',
    ab:(G,w)=>{ } },
  { id:'president', name:'Mr President', isTX:false, isDoubles:false,
    serve:{acc:55,pwr:85,spin:2}, rally:{acc:70,pwr:80,spin:2},
    abt:'Executive Order: Reverse a lost point once per game (not nat 1).',
    ab:(G,w)=>{ G.fl[w].exec=true; } },
  { id:'lucas', name:'Lucas Ioakim', isTX:false, isDoubles:false,
    serve:{acc:55,pwr:65,spin:2}, rally:{acc:70,pwr:60,spin:2},
    abt:'Poor Eyesight: Reverse a lost point once per game.',
    ab:(G,w)=>{ G.fl[w].exec=true; } },
  { id:'raf', name:'Raphael Unterkofler', isTX:false, isDoubles:false,
    serve:{acc:85,pwr:70,spin:2}, rally:{acc:70,pwr:70,spin:1},
    abt:'Track Athlete: +20% Accuracy if opponent power > 80.',
    ab:(G,w)=>{ if(effPwr(G,1-w)>80) G.am[w]+=20; } },
  { id:'firstlady', name:'The First Lady', isTX:false, isDoubles:false,
    serve:{acc:65,pwr:60,spin:0,inflict:'Attraction',inflictOnLand:true},
    rally:{acc:75,pwr:60,spin:0,inflict:'Attraction'},
    abt:"The President's Ear: Choose opponent's next card at game end.",
    ab:(G,w)=>{ G.fl[w].presEar=true; } },
  { id:'sensation', name:'The Sensation', isTX:false, isDoubles:false,
    serve:{acc:80,pwr:60,spin:2}, rally:{acc:85,pwr:60,spin:2},
    abt:'Leave it all out there: When losing in games, immune to spin effects.',
    ab:(G,w)=>{ G.fl[w].spinImm=(G.gs[w]<G.gs[1-w]); } },
  { id:'kingket', name:'King Ket', isTX:false, isDoubles:false,
    serve:{acc:65,pwr:65,spin:2}, rally:{acc:70,pwr:40,spin:5},
    abt:'SOPHMEAT: +5% Accuracy and Power after game 5.',
    ab:(G,w)=>{ if(G.gp>=5){ G.am[w]+=5; G.pm[w]+=5; } } },
  { id:'hunchback', name:'The Hunchback', isTX:false, isDoubles:false,
    serve:{acc:60,pwr:60,spin:0}, rally:{acc:60,pwr:60,spin:0},
    abt:'Geography Ball Knowledge: Natural 20 on rolls 18-20.',
    ab:(G,w)=>{ G.fl[w].hunch=true; } },
  { id:'phantom', name:'The Phantom', isTX:false, isDoubles:false,
    serve:{acc:55,pwr:75,spin:0}, rally:{acc:60,pwr:75,spin:0},
    abt:'Beefy Arms: Doubles positive effects, halves negative effects.',
    ab:(G,w)=>{ G.fl[w].phantom=true; } },
  { id:'liameverest', name:'Liam Everest', isTX:false, isDoubles:false,
    serve:{acc:50,pwr:50,spin:0}, rally:{acc:50,pwr:50,spin:0},
    abt:'Undaunted Will: 100% stats vs The Shav. +5% Acc & Pwr per game after first.',
    ab:(G,w)=>{ const pl=G.cp[w][G.ac[w]?.id]||1; if(pl>1){ G.am[w]+=5*(pl-1); G.pm[w]+=5*(pl-1); } } },
  { id:'travis', name:'Travis Kamara', isTX:false, isDoubles:false,
    serve:{acc:70,pwr:70,spin:0}, rally:{acc:50,pwr:90,spin:0},
    abt:'Love of the game: Cannot ever be debuffed.',
    ab:(G,w)=>{ G.fl[w].immuneDeb=true; } },
  { id:'kyle', name:'Kyle Carder', isTX:false, isDoubles:false,
    serve:{acc:50,pwr:50,spin:0}, rally:{acc:50,pwr:50,spin:0},
    abt:'Not Present: -25% Accuracy if point lasts longer than 3 shots.',
    ab:(G,w)=>{ G.fl[w].kyle=true; } },
  { id:'max', name:'MAX DeLellis', isTX:false, isDoubles:false,
    serve:{acc:70,pwr:70,spin:0}, rally:{acc:50,pwr:150,spin:0},
    abt:'Gifted Athlete: Power boosts continue up to 150.',
    ab:(G,w)=>{ G.fl[w].pwrCap=150; } },
  { id:'performative', name:'Mr Performative', isTX:false, isDoubles:false,
    serve:{acc:65,pwr:55,spin:3}, rally:{acc:85,pwr:30,spin:0,inflict:'Depression'},
    abt:'Tai Focus: All coin flip effects immediately won.',
    ab:(G,w)=>{ G.fl[w].coinWin=true; } },
  { id:'lanuk', name:'LANUK', isTX:false, isDoubles:false,
    serve:{acc:100,pwr:70,spin:0}, rally:{acc:75,pwr:100,spin:0},
    abt:'Saudi Prince: Spin shots returned with equal spin.',
    ab:(G,w)=>{ G.fl[w].saudi=true; } },
  { id:'marketbasket', name:'Market Basket Boy', isTX:false, isDoubles:false,
    serve:{acc:70,pwr:70,spin:0}, rally:{acc:70,pwr:70,spin:0},
    abt:'DEWD!: Earns $15/point. Wins point automatically at $75.',
    ab:(G,w)=>{ G.fl[w].mb=true; } },
  { id:'ethan_jonathan', name:'Ethan & Jonathan', isTX:false, isDoubles:true,
    serve:{acc:90,pwr:75,spin:5}, rally:{acc:80,pwr:80,spin:2},
    abt:'Celebration: Enrages opponent, +5% own Accuracy.',
    ab:(G,w)=>{ addCond(G,1-w,'Enraged'); G.am[w]+=5; } },
  { id:'colin_ben', name:'Colin & Ben', isTX:false, isDoubles:true,
    serve:{acc:80,pwr:85,spin:0}, rally:{acc:80,pwr:70,spin:3},
    abt:'AUBERGINE: Once per game, +50% Accuracy for rest of point.',
    ab:(G,w)=>{ G.fl[w].aub=true; } },
  { id:'lucas_yash', name:'Lucas & Yash', isTX:false, isDoubles:true,
    serve:{acc:80,pwr:75,spin:3}, rally:{acc:70,pwr:60,spin:2},
    abt:'Old Timers: +10% Accuracy if opponent is younger (not Liam Everest).',
    ab:(G,w)=>{ const o=G.ac[1-w]; if(o&&o.id!=='liameverest'&&o.id!=='liamtx') G.am[w]+=10; } },
  { id:'yashas_raf', name:'Yashas & Raf', isTX:false, isDoubles:true,
    serve:{acc:70,pwr:70,spin:0}, rally:{acc:75,pwr:0,spin:-1},
    abt:'Underrated: +10% Accuracy if losing this game. D6 spin on rally.',
    ab:(G,w)=>{ if(G.ps[w]<G.ps[1-w]) G.am[w]+=10; } },
  { id:'liamtx', name:'Liam Everest TX', isTX:true, isDoubles:false,
    serve:{acc:100,pwr:100,spin:5}, rally:{acc:100,pwr:100,spin:5},
    abt:"McDonalds at practice???: After winning a point, return to deck, shuffle, draw top card.",
    ab:(G,w)=>{ G.fl[w].liamTX=true; } },
  { id:'anomalitx', name:'The Anomali TX', isTX:true, isDoubles:false,
    serve:{acc:55,pwr:200,spin:3}, rally:{acc:90,pwr:100,spin:5},
    abt:'Thyme Lord: Power boosts continue up to 250.',
    ab:(G,w)=>{ G.fl[w].pwrCap=250; } },
  { id:'presidenttx', name:'Mr President TX', isTX:true, isDoubles:false,
    serve:{acc:100,pwr:100,spin:5}, rally:{acc:100,pwr:90,spin:3},
    abt:'Nuke: Discard opponent active card once per game.',
    ab:(G,w)=>{ G.fl[w].nuke=true; } },
  { id:'cameramantx', name:'Cameraman TX', isTX:true, isDoubles:false,
    serve:{acc:100,pwr:100,spin:3}, rally:{acc:90,pwr:70,spin:10},
    abt:'The Better Mahadevan: Cannot be affected by any negative effects.',
    ab:(G,w)=>{ G.fl[w].immuneAll=true; } },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const PT = ['0','15','30','40','Ad'];

const PTBL = {100:-30,95:-25,90:-20,85:-15,80:-10,75:-5,70:0,65:5,60:10,55:15,50:20,45:25,40:30};

function getPM(p) {
  const ks = Object.keys(PTBL).map(Number).sort((a,b)=>a-b);
  let b = ks[0];
  for(const k of ks) if(p>=k) b=k;
  return PTBL[b] ?? 0;
}

function calcThr(acc, spin, opp, ex) {
  const r = Math.max(5, Math.min(100, acc + getPM(opp) + ex - spin*5));
  return { eff: Math.round(r), thr: Math.max(0, Math.ceil((1-r/100)*20)) };
}

function d20() { return Math.floor(Math.random()*20)+1; }
function d6()  { return Math.floor(Math.random()*6)+1; }

function shuf(a) {
  const b = [...a];
  for(let i=b.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [b[i],b[j]] = [b[j],b[i]];
  }
  return b;
}

function addCond(G, w, c) {
  if(G.fl[w].immuneDeb || G.fl[w].immuneAb || G.fl[w].immuneAll) return;
  if(!G.cond[w].includes(c)) G.cond[w].push(c);
}

function effPwr(G, w) {
  const c = G.ac[w]; if(!c) return 70;
  const mv = (G.phase==='SERVE' && !G.ar) ? c.serve : c.rally;
  let p = (mv.pwr||70) + (G.pm[w]||0);
  p = Math.min(G.fl[w].pwrCap||999, p);
  if(G.cond[w].includes('Enraged'))   p += 5;
  if(G.cond[w].includes('Attraction')) p -= 10;
  return p;
}

function effAcc(G, w, isRally, lockedSpin) {
  const c = G.ac[w]; if(!c) return { eff:75, thr:5 };
  const mv = isRally ? c.rally : c.serve;
  let spin = lockedSpin != null ? lockedSpin : (mv.spin < 0 ? d6() : mv.spin);
  if(G.fl[w].spinImm && isRally) spin = 0;
  let ex = G.am[w]||0;
  if(G.cond[w].includes('Enraged'))   ex -= 15;
  if(G.cond[w].includes('Attraction')) ex -= 5;
  if(G.fl[w].accImm) ex = Math.max(ex, 0);
  if(G.fl[w].kyle && G.rc > 3) ex -= 25;
  if(G.fl[w].phantom) ex = ex>0 ? ex*2 : ex/2;
  if(G.fl[w].aubActive) ex += 50;
  let base = mv.acc;
  if((c.id==='liameverest'||c.id==='liamtx') && G.ac[1-w]?.id==='shav') base = 100;
  return calcThr(base, spin, effPwr(G, 1-w), ex);
}

function ptStr(G) {
  if(!G.ps) return '0-0';
  if(G.tb) return `TB ${G.tbp[0]}-${G.tbp[1]}`;
  const ps = G.ps;
  if(ps[0]>=3 && ps[1]>=3) {
    if(ps[0]===ps[1]) return 'Deuce';
    return ps[0]>ps[1] ? 'Ad-40' : '40-Ad';
  }
  return `${PT[Math.min(ps[0],4)]}-${PT[Math.min(ps[1],4)]}`;
}

function cardById(id) {
  return CARDS.find(c => c.id === id) || null;
}

// Strip non-serialisable function fields for sending over the wire
function stripCard(c) {
  if(!c) return null;
  const { ab, ...rest } = c;
  return rest;
}

function serializeState(G) {
  return {
    ...G,
    ac: G.ac.map(stripCard),
    decks: G.decks.map(d => d.map(stripCard)),
    disc: G.disc.map(d => d.map(stripCard)),
    drawPending: G.drawPending.map(opts => opts ? opts.map(stripCard) : null),
    currentGameCards: G.currentGameCards,
  };
}

// ─── Game state factory ───────────────────────────────────────────────────────

function createGame(p1DeckIds, p2DeckIds, p1Name, p2Name) {
  const makeFullDeck = (ids) =>
    shuf(ids.map(id => ({ ...cardById(id) })).filter(Boolean));

  return {
    phase: 'COIN',
    gs: [0,0], ps: [0,0],
    srv: 0, tb: false, tbp: [0,0], tbsrv: 0, tbsc: 0,
    decks: [makeFullDeck(p1DeckIds), makeFullDeck(p2DeckIds)],
    disc: [[],[]], ac: [null,null], cond: [[],[]],
    log: [], lr: null, lrw: null, lrg: null,
    rc: 0, f1s: true, au: [false,false], ar: false, po: false, winner: null,
    am: [0,0], pm: [0,0], fl: [{},{}], gp: 0, cp: [{},{}],
    money: [0,0], llp: null, lspin: [null,null], nextHitter: 0,
    p1n: p1Name, p2n: p2Name,
    drawPending: [null,null], picksDone: [false,false],
    gameLog: [], currentGameCards: [null,null],
    totalPoints: [0,0], nat20s: [0,0], nat1s: [0,0], doubleFaults: [0,0],
  };
}

// ─── Action processor ────────────────────────────────────────────────────────
// All mutations happen here. Returns { G, events[] } where events are
// log messages to broadcast.

function addLog(G, msg, cls='') {
  G.log.unshift({ msg, cls });
  if(G.log.length > 80) G.log.pop();
}

function pn(G, w) { return w===0 ? G.p1n : G.p2n; }

function processAction(G, action) {
  switch(action.type) {
    case 'FLIP_COIN':       return doFlipCoin(G);
    case 'PICK_CARD':       return doPickCard(G, action.player, action.idx);
    case 'SERVE':           return doServe(G);
    case 'RETURN':          return doReturn(G);
    case 'RALLY':           return doRally(G, action.who);
    case 'USE_ABILITY':     return doUseAbility(G, action.who);
    case 'NUKE':            return doNuke(G, action.who);
    case 'AUBERGINE':       return doAubergine(G, action.who);
    case 'EXEC_ORDER':      return doExecOrder(G, action.who);
    case 'NEXT_POINT':      return doNextPoint(G);
    default: return G;
  }
}

function doFlipCoin(G) {
  const r = Math.random() < .5 ? 0 : 1;
  G.srv = r;
  addLog(G, `Coin flip: ${pn(G,r)} serves first.`, 'lo');
  startDraw(G);
  return G;
}

function startDraw(G) {
  G.drawPending = [null,null];
  G.picksDone   = [false,false];
  G.phase       = 'DRAW';
  dealDraws(G);
}

function dealDraws(G) {
  for(let p=0; p<2; p++) {
    if(G.picksDone[p]) continue;
    if(!G.decks[p].length) {
      G.decks[p] = shuf([...G.disc[p]]);
      G.disc[p]  = [];
      addLog(G, `${pn(G,p)} reshuffled deck.`, p===0?'lp1':'lp2');
    }
    const drawn = G.decks[p].splice(0, 2);
    if(drawn.length === 1) {
      G.ac[p] = { ...drawn[0] };
      G.cp[p][drawn[0].id] = (G.cp[p][drawn[0].id]||0) + 1;
      G.drawPending[p]  = null;
      G.picksDone[p]    = true;
      G.currentGameCards[p] = drawn[0].name;
      addLog(G, `${pn(G,p)} had 1 card — auto-played ${drawn[0].name}.`, p===0?'lp1':'lp2');
    } else {
      G.drawPending[p] = [{ ...drawn[0] }, { ...drawn[1] }];
    }
  }
}

function doPickCard(G, player, idx) {
  const opts = G.drawPending[player];
  if(!opts) return G;
  const chosen = opts[idx], other = opts[1-idx];
  G.ac[player] = { ...chosen };
  G.cp[player][chosen.id] = (G.cp[player][chosen.id]||0) + 1;
  G.decks[player].push(other);
  G.drawPending[player] = null;
  G.picksDone[player]   = true;
  G.currentGameCards[player] = chosen.name;
  addLog(G, `${pn(G,player)} chose ${chosen.name} (${other.name} to bottom of deck).`, player===0?'lp1':'lp2');

  if(G.picksDone[0] && G.picksDone[1]) {
    for(let p=0; p<2; p++) {
      const card = cardById(G.ac[p].id);
      if(card) card.ab(G, p);
    }
    G.phase       = 'SERVE';
    G.f1s         = true;
    G.ar          = false;
    G.rc          = 0;
    G.po          = false;
    G.nextHitter  = G.srv;
    G.au          = [false,false];
  }
  return G;
}

function doServe(G) {
  const s = G.srv;
  const c = G.ac[s]; if(!c) return G;
  const spin = c.serve.spin < 0 ? d6() : c.serve.spin;
  G.lspin[s] = spin;
  const { eff, thr } = effAcc(G, s, false, spin);
  const roll = d20(); G.lr=roll; G.lrw=s;
  const nat20  = roll===20 || (G.fl[s].hunch && roll>=18);
  const nat1   = roll===1;
  const green  = roll > thr;
  G.lrg = green || nat20;
  addLog(G, `${pn(G,s)} serves (${eff}% acc, need >${thr}) — rolled ${roll}`, s===0?'lp1':'lp2');

  if(nat20) { G.nat20s[s]++; addLog(G,'Natural 20 — point won!','lo'); return awardPt(G,s,false); }
  if(nat1 && G.f1s)  { addLog(G,'Nat 1 on 1st serve — fault, no penalty.','lr'); G.f1s=false; return G; }
  if(nat1 && !G.f1s) { G.nat1s[s]++; G.doubleFaults[s]++; addLog(G,'Nat 1 on 2nd serve — double fault!','lr'); return awardPt(G,1-s,true); }
  if(!green && G.f1s)  { addLog(G,'Fault — 2nd serve.','lr'); G.f1s=false; return G; }
  if(!green && !G.f1s) { G.doubleFaults[s]++; addLog(G,'Double fault!','lr'); return awardPt(G,1-s,false); }

  if(c.serve.inflict && c.serve.inflictOnLand) addCond(G, 1-s, c.serve.inflict);
  addLog(G,'Serve in!','lg');
  G.f1s=true; G.ar=true; G.rc=0; G.nextHitter=1-s;
  return G;
}

function doReturn(G) {
  const ret = 1-G.srv;
  const c = G.ac[ret]; if(!c) return G;
  const spin = c.rally.spin < 0 ? d6() : c.rally.spin;
  G.lspin[ret] = spin;
  const { eff, thr } = effAcc(G, ret, true, spin);
  const roll = d20(); G.lr=roll; G.lrw=ret;
  const nat20   = roll===20 || (G.fl[ret].hunch && roll>=18);
  const nat1    = roll===1;
  const depFail = G.cond[ret].includes('Depression') && roll<=5;
  const green   = roll > thr;
  G.lrg = green || nat20;
  addLog(G, `${pn(G,ret)} returns (${eff}% acc, need >${thr}) — rolled ${roll}`, ret===0?'lp1':'lp2');
  if(c.rally.inflict) addCond(G, 1-ret, c.rally.inflict);

  if(nat20) { G.nat20s[ret]++; addLog(G,'Natural 20!','lo'); G.ar=false; return awardPt(G,ret,false); }
  if(nat1||depFail||!green) {
    if(nat1) G.nat1s[ret]++;
    addLog(G, `${nat1?'Nat 1':'Red zone'} on return — ${pn(G,G.srv)} wins the point.`,'lr');
    G.ar=false; return awardPt(G, G.srv, nat1);
  }
  G.ar=false; G.rc=1; G.au=[false,false]; G.nextHitter=G.srv;
  addLog(G,'Return in! Rally begins.','lg');
  return G;
}

function doRally(G, w) {
  const c = G.ac[w]; if(!c) return G;
  const spin = c.rally.spin < 0 ? d6() : c.rally.spin;
  G.lspin[w] = spin;
  const { eff, thr } = effAcc(G, w, true, spin);
  const roll = d20(); G.lr=roll; G.lrw=w; G.rc++;
  const nat20   = roll===20 || (G.fl[w].hunch && roll>=18);
  const nat1    = roll===1;
  const depFail = G.cond[w].includes('Depression') && roll<=5;
  const green   = roll > thr;
  G.lrg = green || nat20;
  addLog(G, `${pn(G,w)} rallies (${eff}% acc, need >${thr}) — rolled ${roll}`, w===0?'lp1':'lp2');
  if(c.rally.inflict) addCond(G, 1-w, c.rally.inflict);

  if(nat20) { G.nat20s[w]++; addLog(G,'Natural 20!','lo'); return awardPt(G,w,false); }
  if(nat1||depFail||!green) {
    if(nat1) G.nat1s[w]++;
    addLog(G, `${nat1?'Nat 1':'Red zone'} — ${pn(G,1-w)} wins the point.`,'lr');
    return awardPt(G, 1-w, nat1);
  }
  G.fl[w].aubActive = false;
  G.nextHitter = 1-w;
  addLog(G,'Shot in!','lg');
  return G;
}

function doUseAbility(G, w) {
  if(G.au[w] || G.rc < 1) return G;
  const c = G.ac[w]; if(!c || G.fl[w].immuneAb) return G;
  G.au[w] = true;
  const card = cardById(c.id);
  if(card) card.ab(G, w);
  addLog(G, `${pn(G,w)} uses ${c.name}'s ability.`, w===0?'lp1':'lp2');
  return G;
}

function doNuke(G, w) {
  if(!G.fl[w].nuke || G.fl[w].nukeUsed) return G;
  G.fl[w].nukeUsed = true;
  const opp = 1-w;
  if(G.ac[opp]) { G.disc[opp].push(G.ac[opp]); G.ac[opp]=null; }
  if(!G.decks[opp].length) { G.decks[opp]=shuf([...G.disc[opp]]); G.disc[opp]=[]; }
  G.ac[opp] = G.decks[opp].shift() || null;
  addLog(G, `NUKE! ${pn(G,opp)} forced onto ${G.ac[opp]?.name||'nothing'}.`,'lo');
  return G;
}

function doAubergine(G, w) {
  if(!G.fl[w].aub || G.fl[w].aubUsed) return G;
  G.fl[w].aubUsed   = true;
  G.fl[w].aubActive = true;
  addLog(G, `AUBERGINE! ${pn(G,w)} gets +50% Accuracy this point.`,'lo');
  return G;
}

function doExecOrder(G, w) {
  if(!G.fl[w].exec || G.fl[w].execUsed) return G;
  if(!G.llp || G.llp.nat1 || G.llp.who !== w) return G;
  G.fl[w].execUsed = true;
  G.ps[w]++;
  G.ps[1-w] = Math.max(0, G.ps[1-w]-1);
  addLog(G, `${pn(G,w)} reverses the last point! ${ptStr(G)}`,'lo');
  return G;
}

function doNextPoint(G) {
  G.po=false; G.f1s=true; G.ar=false; G.rc=0; G.au=[false,false];
  G.fl[0].aubActive=false; G.fl[1].aubActive=false; G.lspin=[null,null];

  if(G.fl[0].gc || G.fl[1].gc) {
    const gc  = G.fl[0].gc ? 0 : 1;
    const win = G.fl[gc].coinWin || Math.random()<.5;
    if(!win) { addLog(G,`Glass Cannon: tails — game lost!`,'lr'); return awardGame(G, 1-gc); }
    addLog(G,`Glass Cannon: heads — continue.`,'lg');
  }
  G.phase      = 'SERVE';
  G.nextHitter = G.srv;
  return G;
}

// ─── Point / game awarding ───────────────────────────────────────────────────

function awardPt(G, w, wasNat1) {
  G.totalPoints[w]++;
  G.llp = { who: 1-w, nat1: wasNat1 };
  G.fl[w].aubActive = false;

  if(G.fl[w].mb) {
    G.money[w] += 15;
    if(G.money[w] >= 75) addLog(G, `Market Basket Boy wins point at $${G.money[w]}!`,'lo');
  }

  if(G.fl[w].liamTX) {
    G.disc[w].push(G.ac[w]);
    if(!G.decks[w].length) { G.decks[w]=shuf([...G.disc[w]]); G.disc[w]=[]; }
    G.ac[w] = G.decks[w].shift() || null;
    if(G.ac[w]) addLog(G, `Liam TX returns — now playing ${G.ac[w].name}.`,'lo');
  }

  G.po = true;

  if(G.tb) {
    G.tbp[w]++; G.tbsc++;
    if(G.tbsc===1) G.tbsrv=1-G.tbsrv;
    else if((G.tbsc-1)%2===0) G.tbsrv=1-G.tbsrv;
    if(Math.max(...G.tbp)>=7 && Math.abs(G.tbp[0]-G.tbp[1])>=2) {
      addLog(G, `${pn(G,w)} wins the tiebreak!`,'lo');
      return awardGame(G, w);
    }
    addLog(G, `Tiebreak: ${G.tbp[0]}-${G.tbp[1]}`,'');
  } else {
    G.ps[w]++;
    const ps = G.ps;
    if(ps[0]>=3 && ps[1]>=3) {
      if(Math.abs(ps[0]-ps[1])>=2) return awardGame(G, ps[0]>ps[1]?0:1);
    } else if(Math.max(...ps)>=4) {
      return awardGame(G, ps[0]>ps[1]?0:1);
    }
    addLog(G, `Score: ${ptStr(G)}`, w===0?'lp1':'lp2');
  }
  return G;
}

function awardGame(G, w) {
  G.gameLog.push({
    gameNum: G.gp+1, winner: w,
    p1card: G.currentGameCards[0]||G.ac[0]?.name||'?',
    p2card: G.currentGameCards[1]||G.ac[1]?.name||'?',
  });

  G.gs[w]++; G.gp++;
  G.ps=[0,0]; G.au=[false,false]; G.cond=[[],[]]; G.am=[0,0]; G.pm=[0,0]; G.fl=[{},{}];
  G.currentGameCards=[null,null];
  for(let p=0;p<2;p++) { if(G.ac[p]){ G.disc[p].push(G.ac[p]); G.ac[p]=null; } }

  addLog(G, `Game to ${pn(G,w)}! Set: ${G.gs[0]}-${G.gs[1]}`,'lo');

  const gs   = G.gs;
  const diff = Math.abs(gs[0]-gs[1]);
  if((gs[0]>=6||gs[1]>=6) && (diff>=2||gs[0]===7||gs[1]===7)) {
    G.winner = gs[0]>gs[1] ? 0 : 1;
    G.phase  = 'DONE';
    addLog(G, `${pn(G,G.winner)} wins the set ${gs[0]}-${gs[1]}!`,'lo');
    return G;
  }
  if(gs[0]===6 && gs[1]===6 && !G.tb) {
    G.tb=true; G.tbp=[0,0]; G.tbsrv=G.srv; G.tbsc=0;
    addLog(G,'6-6 — Tiebreak!','lo');
  }
  if(!G.tb) G.srv = 1-G.srv;
  G.f1s=true; G.ar=false; G.rc=0; G.po=false; G.llp=null; G.lspin=[null,null];
  startDraw(G);
  return G;
}

// ─── Deck validation ─────────────────────────────────────────────────────────

function validateDeck(ids, mode) {
  const sz   = mode==='singles' ? 15 : 25;
  const errs = [];
  const cnt  = {};
  if(ids.length !== sz) errs.push(`Need ${sz} cards (have ${ids.length})`);
  let txct = 0;
  for(const id of ids) cnt[id] = (cnt[id]||0)+1;
  for(const [id,n] of Object.entries(cnt)) {
    const c = CARDS.find(x=>x.id===id);
    if(!c) { errs.push(`Unknown card: ${id}`); continue; }
    if(c.isTX) { txct+=n; if(n>1) errs.push(`${c.name}: only 1 TX copy`); }
    else if(n>3) errs.push(`${c.name}: max 3 copies`);
    if(mode==='singles' && c.isDoubles) errs.push('Doubles cards not allowed in Singles');
  }
  if(txct > 1) errs.push('Only 1 TX card per deck');
  return errs;
}

module.exports = { CARDS, createGame, processAction, serializeState, validateDeck, ptStr };
