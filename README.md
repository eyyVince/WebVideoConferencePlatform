# 🎥 Video Conference MVP

A real-time peer-to-peer video conferencing platform built with **WebRTC**, **Node.js + Socket.io**, and **React**. Supports up to 3 people in a room.

## Features

✅ **Real-time video/audio streaming** — peer-to-peer WebRTC connections  
✅ **Multi-person conferencing** — up to 3 participants per room  
✅ **Room-based architecture** — join/leave rooms dynamically  
✅ **Automatic peer discovery** — signaling server handles all coordination  
✅ **ICE candidate handling** — works through NAT/firewalls  
✅ **Responsive UI** — works on desktop and mobile  

## Project Structure

```
video-conference-mvp/
├── server.js                 # Node.js + Socket.io signaling server
├── package.json              # Server dependencies
├── src/
│   ├── VideoConference.jsx   # Main React component (WebRTC logic)
│   ├── VideoConference.css   # Styling
│   ├── App.jsx               # App wrapper
│   ├── App.css
│   ├── index.jsx             # React entry point
│   └── package.json          # Frontend dependencies
├── public/
│   └── index.html            # HTML template
├── .env.example              # Environment variables template
└── README.md
```

## Local Development

### Prerequisites

- Node.js 16+ and npm
- Modern browser with WebRTC support (Chrome, Firefox, Safari, Edge)
- Webcam and microphone

### Step 1 — Install & Run Backend

```bash
# Install signaling server dependencies
npm install

# Start the signaling server
node server.js
```

Server runs on `http://localhost:3001` by default.

### Step 2 — Install & Run Frontend

In a **separate terminal**:

```bash
cd src

# Install React dependencies
npm install

# Start React dev server
npm start
```

Frontend runs on `http://localhost:3000` by default.

### Step 3 — Test Locally

1. Open `http://localhost:3000` in your browser (or two browser windows)
2. Enter a **Room ID** (e.g., "test-room") and your **Name**
3. Click **Join Conference**
4. Open the same room ID in a second window to test with two participants
5. Optional: Open a third window to test 3-person conferencing (max)

## How It Works

### Architecture

```
Browser A (WebRTC Peer A)  ←→  [Signaling Server]  ←→  Browser B (WebRTC Peer B)
                                 (Node + Socket.io)
                                 
                           ↑
                   [ICE Candidates]
                   [Offers/Answers]
                   [Room Management]
```

### WebRTC Flow

1. **User joins a room** — browser connects to signaling server via Socket.io
2. **Peer discovery** — server notifies user of existing peers in the room
3. **Offer/Answer negotiation** — peers exchange WebRTC connection offers
4. **ICE candidate gathering** — both peers send NAT traversal candidates
5. **Direct peer connection** — once negotiated, video/audio flows peer-to-peer
6. **Leave room** — cleanup connections and notify server

### Key Components

| Component | Responsibility |
|---|---|
| **server.js** | Socket.io signaling, room management, SDP/ICE relay |
| **VideoConference.jsx** | WebRTC peer connections, media streams, UI |
| **Socket.io events** | `join-room`, `send-offer`, `send-answer`, `send-ice-candidate`, `peer-left` |

## Cloud Deployment

### Deploy Backend to Render

1. **Commit to GitHub** (if not already):
```bash
git init
git add .
git commit -m "Initial video conference MVP"
git push -u origin main
```

2. Go to **render.com** → **New +** → **Web Service**
3. Connect your GitHub repo
4. Configure:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Plan:** Free
5. Deploy — you'll get a URL like `https://video-conference-xyz.onrender.com`

### Deploy Frontend to Vercel

1. **Create a `vercel.json`** in the root:
```json
{
  "buildCommand": "cd src && npm run build",
  "outputDirectory": "src/build"
}
```

2. **Update `.env`** with your Render backend URL:
```
REACT_APP_SIGNAL_SERVER=https://video-conference-xyz.onrender.com
```

3. Go to **vercel.com** → **New Project** → select your repo
4. **Framework Preset:** React
5. **Root Directory:** (leave blank / default)
6. **Environment Variables:** Add `REACT_APP_SIGNAL_SERVER=https://...`
7. Deploy — you'll get a URL like `https://video-conference.vercel.app`

### Test Cloud Deployment

1. Open your Vercel frontend URL in two different browsers
2. Use the same **Room ID** to join the same conference
3. Video should stream directly between the two browsers (peer-to-peer)

## Configuration

### Signaling Server (server.js)

```javascript
const PORT = process.env.PORT || 3001;    // Listen port
const MAX_PEERS = 3;                      // Max peers per room
```

### Frontend Environment

Create `.env` in the root (copy from `.env.example`):

```
REACT_APP_SIGNAL_SERVER=http://localhost:3001    # Local
# or
REACT_APP_SIGNAL_SERVER=https://your-app.onrender.com  # Production
```

## Troubleshooting

### "Camera/mic access denied"

- Check browser permissions (Settings → Privacy & Security)
- Use HTTPS in production (Render/Vercel both use HTTPS by default)
- Firefox/Safari may require user gesture before accessing devices

### "No video from peer"

- Confirm both users are in the same **Room ID**
- Check browser console for connection errors
- Verify firewall/network allows WebRTC (may block some ICE candidates)
- Try the [Render deployment](https://www.onrender.com) over local testing (more stable for NAT traversal)

### Connection keeps dropping

- Render free tier sleeps after 15 minutes of inactivity — deploy to paid tier for production
- Check STUN servers are reachable (Google's stun servers may be blocked in some regions)
- Try adding a TURN server in `RTCConfig` if peers are behind restrictive NAT

### "Room is full"

- Maximum 3 peers per room by design
- Create a new room with a different **Room ID**

## Performance Notes

- **Peer-to-peer (not SFU)** — bandwidth scales well but CPU usage per browser increases with peer count
- **Best performance** — 2 people (simple), 3 people (acceptable)
- **For 5+ people** — consider an SFU (Selective Forwarding Unit) like Jitsi or Livekit instead

## Security Considerations

This MVP prioritizes simplicity over security. For production:

1. **Add authentication** — verify users before allowing room join
2. **Encrypt signaling** — use WSS (secure WebSocket) instead of WS
3. **Add rate limiting** — prevent room-joining spam
4. **Validate input** — sanitize Room ID and display names
5. **CORS policy** — restrict signaling server to known frontend origins

## Future Improvements

- [ ] Screen sharing (WebRTC getDisplayMedia)
- [ ] Chat messages
- [ ] Recording (MediaRecorder API)
- [ ] Room persistence (database)
- [ ] User authentication
- [ ] SFU backend for 5+ participants
- [ ] Mobile app (React Native)

## Stack

| Layer | Tech |
|---|---|
| **Signaling** | Node.js, Express, Socket.io |
| **WebRTC** | Browser RTCPeerConnection API |
| **Frontend** | React 18, modern CSS |
| **Hosting** | Render (backend), Vercel (frontend) |

## License

MIT

---

**Built for learning real-time web communication patterns and WebRTC fundamentals.**
