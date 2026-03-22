# ⬡ Adhi Secret Chat

A real-time encrypted chat application with password-protected vault access.

## Features

- 🔒 **Password-protected** — only those with the passphrase can enter
- 💬 **Real-time messaging** — powered by Socket.io
- 📜 **Message history** — last 100 messages served on join
- ✍️ **Typing indicators** — see who's typing live
- 👥 **Online users sidebar** — color-coded member list
- 🎨 **Dark luxury UI** — scanline aesthetic, amber-gold accents

---

## Local Development

```bash
# Install dependencies
npm install

# Start (default password: adhi2024)
npm start

# Or with a custom password
CHAT_PASSWORD=yourpassword npm start
```

Open http://localhost:3000

---

## Deploy to Render (recommended, free tier)

1. Push this folder to a **GitHub repository**
2. Go to [render.com](https://render.com) → **New Web Service**
3. Connect your GitHub repo
4. Render auto-detects `render.yaml` — click **Apply**
5. Set the `CHAT_PASSWORD` environment variable to your desired passphrase
6. Deploy!

**Render Free Tier notes:**
- Service sleeps after 15 min of inactivity (free plan)
- Upgrade to Starter ($7/mo) for always-on

---

## Deploy to Railway

1. Push this folder to a **GitHub repository**
2. Go to [railway.app](https://railway.app) → **New Project → Deploy from GitHub**
3. Select your repo
4. Add environment variable: `CHAT_PASSWORD = yourpassword`
5. Railway auto-detects `railway.toml` and deploys

---

## Environment Variables

| Variable        | Default    | Description                        |
|-----------------|------------|------------------------------------|
| `CHAT_PASSWORD` | `adhi2024` | The shared vault passphrase        |
| `PORT`          | `3000`     | Server port (auto-set by platform) |

---

## Project Structure

```
adhi-secret-chat/
├── server.js          # Express + Socket.io backend
├── public/
│   └── index.html     # Frontend (served statically)
├── package.json
├── render.yaml        # Render deployment config
├── railway.toml       # Railway deployment config
└── README.md
```

---

## Tech Stack

- **Backend**: Node.js, Express, Socket.io
- **Frontend**: Vanilla HTML/CSS/JS (no framework needed)
- **Auth**: Shared passphrase verified server-side
- **Real-time**: WebSocket via Socket.io
