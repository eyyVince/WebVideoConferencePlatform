# Quick Start (5 minutes)

## Terminal 1 — Run Signaling Server

```bash
# Clone/download the project
cd video-conference-mvp

# Install server dependencies
npm install

# Start server
node server.js
```

Expected output:
```
🎥 Video Conference Signaling Server running on port 3001
📍 Connect from frontend at ws://localhost:3001
```

## Terminal 2 — Run React Frontend

```bash
# In a NEW terminal, same project folder
cd src

# Install React dependencies
npm install

# Start React dev server
npm start
```

Browser will auto-open `http://localhost:3000`.

## Test It

1. In your browser, enter:
   - **Room ID:** `test-room`
   - **Name:** Your name
   - Click **Join Conference**

2. Open a **second browser window** (or incognito), same URL
   - **Room ID:** `test-room` (same!)
   - **Name:** Friend's name
   - Click **Join Conference**

3. Both browsers should show each other's video streams

Done! You now have a working video conference running locally.

## Next Steps

- Play with the UI — add a second peer, try leaving/joining
- Read the code comments in `VideoConference.jsx` to understand WebRTC flow
- Deploy to cloud: follow the "Cloud Deployment" section in README.md
