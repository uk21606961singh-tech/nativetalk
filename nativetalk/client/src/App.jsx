import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import Auth from './Auth.jsx';
import Home from './Home.jsx';
import Chat from './Chat.jsx';
import CallProvider from './Call.jsx';

const themes = ['emerald', 'night', 'retro'];

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('session') || 'null'));
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'emerald');
  const [socket, setSocket] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  function save(next) {
    if (next) localStorage.setItem('session', JSON.stringify(next));
    else {
      localStorage.removeItem('session');
      queryClient.clear();
    }
    setSession(next);
  }

  useEffect(() => {
    if (!session) return;
    const s = io({ auth: { token: session.token } });
    s.on('connect_error', (e) => e.message === 'unauthorized' && save(null));
    s.on('connect', () => queryClient.invalidateQueries());
    s.on('message', (msg) => {
      const peer = msg.room.split(':').find((id) => id !== session.user._id);
      queryClient.setQueryData(['messages', peer], (old) =>
        old && !old.some((m) => m._id === msg._id) ? [...old, msg] : old);
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      if (msg.from !== session.user._id && location.pathname !== `/chat/${msg.from}`) toast('New message');
    });
    setSocket(s);
    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, [session]);

  return (
    <div className="min-h-screen bg-base-200">
      <header className="navbar bg-base-100 px-4 gap-2">
        <Link to="/" className="flex-1 text-xl font-bold">NativeTalk</Link>
        <select aria-label="Theme" className="select select-sm select-bordered" value={theme} onChange={(e) => setTheme(e.target.value)}>
          {themes.map((t) => <option key={t}>{t}</option>)}
        </select>
        {session && <button className="btn btn-sm" onClick={() => save(null)}>Log out</button>}
      </header>
      <main className="mx-auto max-w-2xl p-4">
        {!session ? <Auth onAuth={save} /> : !socket ? <p>Connecting…</p> : (
          <CallProvider socket={socket}>
            <Routes>
              <Route path="/" element={<Home session={session} />} />
              <Route path="/chat/:peerId" element={<Chat session={session} socket={socket} />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </CallProvider>
        )}
      </main>
    </div>
  );
}
