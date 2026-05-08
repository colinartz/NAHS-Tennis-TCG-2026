# Tennis TCG 🎾

Real-time multiplayer trading card game — Node.js + Socket.io backend, vanilla JS frontend.

---

## Project structure

```
tennis-tcg/
├── server.js          # Express + Socket.io server
├── src/
│   └── gameLogic.js   # All card definitions + game engine (no DOM)
├── public/
│   └── index.html     # Full frontend (deck builder, lobby, game, history)
├── package.json
└── .gitignore
```

---

## Local development

```bash
npm install
npm run dev      # starts nodemon on :3000
# open http://localhost:3000 in two tabs
```

---

## Deploy to the internet (free)

This needs **two** free services:
- **Railway** for the Node.js server (backend)
- **Netlify** for the HTML frontend (optional — Railway also serves the static files, so you only need Railway if you want a single deployment)

### Option A — Railway only (simplest)

Railway serves both the backend AND the `public/` folder automatically.

1. Push this repo to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub repo
3. Select your repo
4. Railway auto-detects Node.js and runs `npm start`
5. In Railway dashboard → Settings → Networking → Generate domain
6. Share that URL with your friend — done!

**No environment variables needed** for basic play. If you want persistence across server restarts, add Redis (see below).

### Option B — Railway (backend) + Netlify (frontend)

Use this if you want the frontend on Netlify's CDN for faster loads.

**Backend on Railway:**
1. Push repo to GitHub
2. Railway → New Project → Deploy from GitHub
3. Add environment variable: `FRONTEND_URL=https://your-netlify-site.netlify.app`
4. Generate a Railway domain — note it down (e.g. `tennis-tcg.up.railway.app`)

**Frontend on Netlify:**
1. Netlify → New site → Import from GitHub → same repo
2. Build command: (leave empty)
3. Publish directory: `public`
4. Add environment variable in Netlify: none needed
5. In `public/index.html`, update the `SOCKET_URL` line:
   ```js
   const SOCKET_URL = 'https://tennis-tcg.up.railway.app';
   ```
6. Deploy

### Adding Redis for persistence (optional)

In Railway, add a Redis plugin to your project. Railway automatically sets `REDIS_URL`. The server detects it and uses Redis for room state — games survive server restarts.

---

## How multiplayer works

1. Player 1 opens the site, enters their name, clicks **Create room** → gets a 4-letter code
2. Player 2 opens the site, enters their name, enters the code, clicks **Join**
3. Both are taken to the lobby — each builds/selects a deck
4. Player 1 (host) clicks **Start match**
5. All game actions emit over Socket.io — the server runs the authoritative game logic and broadcasts state to both clients
6. Match history is stored in the room (shared between both players)

---

## Rules summary

- Win one set of tennis (first to 6 games, win by 2; tiebreak at 6-6)
- 15-card Singles deck (25 for Doubles), max 1 TX card, max 3 copies of any non-TX card
- Each game: draw 2 cards, choose 1 to play (other goes to bottom of deck)
- D20 rolls — green zone = shot lands, red zone = lose the point
- Serve only: fault on first fail, double fault on second
- Abilities usable during rally (not on serve or serve return)
- Critical success: nat 20 wins the point. Critical failure: nat 1 loses it (except first serve)
