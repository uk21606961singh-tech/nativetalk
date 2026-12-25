# NativeTalk
MERN language exchange app: chat over Socket.io, video calls over WebRTC.

## Run in VS Code
Needs Node 22+ and MongoDB (local, or a free Atlas cluster).
1. File > Open Folder > nativetalk, then open the terminal (Ctrl+`).
2. Copy `.env.example` to `.env` and set MONGO_URI and JWT_SECRET.
3. `npm run install:all`
4. `npm run dev`, then open http://localhost:5173
5. To try it alone: use a normal and a private window. A speaks Hindi, learns English; B speaks English, learns Hindi.

Server debugging: build the client once, then press F5 (serves on port 5000).

## Test and deploy
`npm test` runs the unit tests. Push to GitHub, then create a Render Blueprint from the repo and set MONGO_URI.
Commit the `package-lock.json` files created by your first install.

## How a call works
ring, accept, offer, answer, ICE candidates. The server only relays these; audio and video go peer to peer.
Only STUN is configured, so some networks (campus Wi-Fi, mobile data) will need a TURN server.
