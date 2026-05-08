'use strict';

const express  = require('express');
const http     = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path     = require('path');

const {
  CARDS,
  createGame,
  processAction,
  serializeState,
  validateDeck,
} = require('./src/gameLogic');

// ─── App setup ────────────────────────────────────────────────────────────────

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET','POST'] }
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── In-memory room store ────────────────────────────────────────────────────
// For production you'd persist this to Redis, but this is correct for Railway.

const rooms = new Map();
// rooms[code] = {
//   code, hostId, guestId,
//   hostName, guestName,
//   hostDeck: { name, ids, mode },
//   guestDeck: { name, ids, mode },
//   G: GameState | null,
//   matchHistory: [],
//   savedDecks: { [socketId]: Deck[] }  — stored per-client
// }

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({length:4}, () => chars[Math.floor(Math.random()*chars.length)]).join('');
}

function getRoomBySocket(socketId) {
  for(const room of rooms.values()) {
    if(room.hostId === socketId || room.guestId === socketId) return room;
  }
  return null;
}

function playerIndex(room, socketId) {
  return room.hostId === socketId ? 0 : 1;
}

// ─── Socket.io ───────────────────────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log(`[+] ${socket.id} connected`);

  // ── Deck management (per-session, stored server-side keyed by socket) ──

  socket.on('save_deck', ({ name, ids, mode }) => {
    if(!socket.decks) socket.decks = [];
    const errs = validateDeck(ids, mode);
    if(errs.length) { socket.emit('error', { msg: errs.join(', ') }); return; }
    const existing = socket.decks.findIndex(d => d.name === name);
    const entry = { name, ids, mode };
    if(existing >= 0) socket.decks[existing] = entry;
    else socket.decks.push(entry);
    socket.emit('decks_updated', socket.decks);
  });

  socket.on('delete_deck', ({ name }) => {
    if(!socket.decks) socket.decks = [];
    socket.decks = socket.decks.filter(d => d.name !== name);
    socket.emit('decks_updated', socket.decks);
  });

  socket.on('get_decks', () => {
    socket.emit('decks_updated', socket.decks || []);
  });

  // ── Room creation ──

  socket.on('create_room', ({ playerName }) => {
    let code;
    do { code = generateCode(); } while(rooms.has(code));

    const room = {
      code,
      hostId: socket.id,
      guestId: null,
      hostName: playerName || 'Player 1',
      guestName: null,
      hostDeck: null,
      guestDeck: null,
      G: null,
      matchHistory: [],
    };
    rooms.set(code, room);
    socket.join(code);
    socket.emit('room_created', { code, playerIndex: 0 });
    console.log(`[room] ${code} created by ${socket.id}`);
  });

  // ── Room joining ──

  socket.on('join_room', ({ code, playerName }) => {
    const room = rooms.get(code.toUpperCase());
    if(!room) { socket.emit('error', { msg: `Room ${code} not found.` }); return; }
    if(room.guestId && room.guestId !== socket.id) {
      socket.emit('error', { msg: 'Room is full.' }); return;
    }
    room.guestId   = socket.id;
    room.guestName = playerName || 'Player 2';
    socket.join(code);

    // Tell both players the room is ready
    socket.emit('room_joined', { code, playerIndex: 1 });
    io.to(code).emit('room_ready', {
      code,
      host:  room.hostName,
      guest: room.guestName,
    });
    console.log(`[room] ${socket.id} joined ${code}`);
  });

  // ── Deck selection (pre-match) ──

  socket.on('select_deck', ({ deckName }) => {
    const room = getRoomBySocket(socket.id);
    if(!room) { socket.emit('error', { msg: 'Not in a room.' }); return; }
    const deck = (socket.decks||[]).find(d => d.name === deckName);
    if(!deck) { socket.emit('error', { msg: 'Deck not found.' }); return; }

    const idx = playerIndex(room, socket.id);
    if(idx === 0) room.hostDeck  = deck;
    else          room.guestDeck = deck;

    io.to(room.code).emit('lobby_state', {
      p1Deck: room.hostDeck  ? { name: room.hostDeck.name,  mode: room.hostDeck.mode  } : null,
      p2Deck: room.guestDeck ? { name: room.guestDeck.name, mode: room.guestDeck.mode } : null,
    });
  });

  // ── Start match ──

  socket.on('start_match', () => {
    const room = getRoomBySocket(socket.id);
    if(!room) return;
    if(!room.hostDeck || !room.guestDeck) {
      socket.emit('error', { msg: 'Both players must select a deck.' }); return;
    }
    if(room.hostId !== socket.id) {
      socket.emit('error', { msg: 'Only the host can start the match.' }); return;
    }

    room.G = createGame(
      room.hostDeck.ids,
      room.guestDeck.ids,
      room.hostName,
      room.guestName,
    );

    io.to(room.code).emit('game_state', serializeState(room.G));
    console.log(`[room] ${room.code} match started`);
  });

  // ── Game actions ──

  socket.on('game_action', (action) => {
    const room = getRoomBySocket(socket.id);
    if(!room || !room.G) return;

    const idx = playerIndex(room, socket.id);

    // Basic guard: only the right player can act
    const G = room.G;
    const allowedActions = getAllowedActions(G, idx);
    if(!allowedActions.includes(action.type)) {
      socket.emit('error', { msg: `Action ${action.type} not allowed right now.` });
      return;
    }

    room.G = processAction(room.G, { ...action, who: idx });

    // If match just finished, record it
    if(room.G.phase === 'DONE' && !room.G._recorded) {
      room.G._recorded = true;
      room.matchHistory.unshift({
        id: uuidv4(),
        p1n: room.G.p1n, p2n: room.G.p2n,
        p1deck: room.hostDeck.name, p2deck: room.guestDeck.name,
        winner: room.G.winner,
        finalScore: [...room.G.gs],
        totalPoints: [...room.G.totalPoints],
        nat20s: [...room.G.nat20s],
        nat1s: [...room.G.nat1s],
        doubleFaults: [...room.G.doubleFaults],
        games: room.G.gp,
        gameLog: [...room.G.gameLog],
        date: new Date().toLocaleString(),
      });
    }

    io.to(room.code).emit('game_state', serializeState(room.G));
  });

  // ── Rematch ──

  socket.on('rematch', () => {
    const room = getRoomBySocket(socket.id);
    if(!room || !room.hostDeck || !room.guestDeck) return;
    room.G = createGame(
      room.hostDeck.ids,
      room.guestDeck.ids,
      room.hostName,
      room.guestName,
    );
    io.to(room.code).emit('game_state', serializeState(room.G));
  });

  // ── History ──

  socket.on('get_history', () => {
    const room = getRoomBySocket(socket.id);
    if(!room) return;
    socket.emit('history', room.matchHistory);
  });

  // ── Disconnect ──

  socket.on('disconnect', () => {
    console.log(`[-] ${socket.id} disconnected`);
    const room = getRoomBySocket(socket.id);
    if(!room) return;
    io.to(room.code).emit('opponent_disconnected', {
      msg: `${playerIndex(room, socket.id)===0 ? room.hostName : room.guestName} disconnected.`
    });
    // Keep room alive for 60s for reconnect
    setTimeout(() => {
      const r = rooms.get(room.code);
      if(r && (!r.hostId || !r.guestId)) rooms.delete(room.code);
    }, 60_000);
  });
});

// ─── What actions is each player allowed to send? ────────────────────────────

function getAllowedActions(G, idx) {
  if(G.phase === 'COIN')  return ['FLIP_COIN'];
  if(G.phase === 'DRAW')  return ['PICK_CARD'];
  if(G.phase === 'DONE')  return [];

  const srv = G.srv, ret = 1-srv;
  const cur = G.nextHitter != null ? G.nextHitter : srv;

  if(G.phase === 'SERVE' && !G.ar && !G.rc && !G.po) {
    // Either player can initiate if it's their serve
    if(idx === srv) return ['SERVE'];
    return [];
  }
  if(G.ar) {
    if(idx === ret) return ['RETURN'];
    return [];
  }
  if(G.rc > 0 && !G.po) {
    if(idx !== cur) return [];
    const actions = ['RALLY'];
    if(!G.au[cur] && G.rc >= 1) actions.push('USE_ABILITY');
    if(G.fl[cur].nuke && !G.fl[cur].nukeUsed) actions.push('NUKE');
    if(G.fl[cur].aub  && !G.fl[cur].aubUsed)  actions.push('AUBERGINE');
    if(G.fl[cur].exec && !G.fl[cur].execUsed && G.llp?.who===cur && !G.llp?.nat1)
      actions.push('EXEC_ORDER');
    return actions;
  }
  if(G.po) {
    // Either player can trigger exec order for themselves, both can advance
    const actions = ['NEXT_POINT'];
    for(let p=0; p<2; p++) {
      if(idx===p && G.fl[p].exec && !G.fl[p].execUsed && G.llp?.who===p && !G.llp?.nat1)
        actions.push('EXEC_ORDER');
    }
    return actions;
  }
  return [];
}

// ─── REST: card list for clients that need it ─────────────────────────────────

app.get('/api/cards', (req, res) => {
  res.json(CARDS.map(({ ab, ...rest }) => rest));
});

// ─── Start ───────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Tennis TCG server running on :${PORT}`);
});
