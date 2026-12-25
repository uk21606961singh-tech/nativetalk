import express from 'express';
import http from 'node:http';
import path from 'node:path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { User, Message } from './models.js';
import { roomId, validateSignup } from './lib.js';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

const { PORT = 5000, MONGO_URI, JWT_SECRET } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.json({ limit: '10kb' }));

const session = (u) => ({
  token: jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '7d' }),
  user: { _id: u.id, name: u.name, native: u.native, learning: u.learning },
});

// Express 4 does not catch rejected promises on its own
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

const auth = (req, res, next) => {
  try {
    req.userId = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in again' });
  }
};

app.post('/api/signup', wrap(async (req, res) => {
  const error = validateSignup(req.body);
  if (error) return res.status(400).json({ error });
  const { name, email, password, native, learning } = req.body;
  if (await User.exists({ email: email.toLowerCase() }))
    return res.status(409).json({ error: 'That email is already registered' });
  const user = await User.create({ name, email, native, learning, password: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
}));

app.post('/api/login', wrap(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(req.body.password), user.password)))
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json(session(user));
}));

// Partners are native speakers of what you are learning
app.get('/api/partners', auth, wrap(async (req, res) => {
  const me = await User.findById(req.userId);
  if (!me) return res.status(401).json({ error: 'Please log in again' });
  res.json(await User.find({ native: me.learning, _id: { $ne: me._id } }, 'name native learning').limit(50));
}));

// Everyone you already have a chat with can be reached too
app.get('/api/contacts', auth, wrap(async (req, res) => {
  const rooms = await Message.distinct('room', { room: new RegExp(req.userId) });
  const ids = rooms.map((r) => r.split(':').find((id) => id !== req.userId));
  res.json(await User.find({ _id: { $in: ids } }, 'name native learning'));
}));

app.get('/api/messages/:peer', auth, wrap(async (req, res) => {
  const list = await Message.find({ room: roomId(req.userId, req.params.peer) }).sort({ createdAt: -1 }).limit(100);
  res.json(list.reverse());
}));

io.use((socket, next) => {
  try {
    socket.userId = jwt.verify(socket.handshake.auth.token, JWT_SECRET).id;
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});

io.on('connection', (socket) => {
  const me = socket.userId;
  socket.join(me);

  socket.on('message', async ({ to, text } = {}, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const clean = String(text ?? '').trim();
      if (!clean || !mongoose.isValidObjectId(to) || !(await User.exists({ _id: to }))) return ack({ error: 'Message not sent' });
      const msg = await Message.create({ room: roomId(me, to), from: me, text: clean });
      io.to(to).to(me).emit('message', msg);
      ack({ ok: true });
    } catch {
      ack({ error: 'Message not sent' });
    }
  });

  // Relay WebRTC signalling; media flows peer to peer
  socket.on('signal', ({ to, ...data } = {}) => {
    if (mongoose.isValidObjectId(to)) io.to(to).emit('signal', { ...data, from: me });
  });
});

const dist = path.resolve(import.meta.dirname, '../client/dist');
app.use(express.static(dist));
app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: 'Something went wrong' });
});

await mongoose.connect(MONGO_URI);
server.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));

