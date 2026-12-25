import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from './api.js';
import { useCall } from './Call.jsx';

export default function Chat({ session: { token, user }, socket }) {
  const { peerId } = useParams();
  const [text, setText] = useState('');
  const end = useRef(null);
  const startCall = useCall();
  const { data = [], error } = useQuery({
    queryKey: ['messages', peerId],
    queryFn: () => api(`/messages/${peerId}`, { token }),
  });

  useEffect(() => end.current?.scrollIntoView(), [data.length]);

  function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    socket.timeout(5000).emit('message', { to: peerId, text }, (err, res) => {
      if (err || res.error) return toast.error('Message not sent. Try again.');
      setText('');
    });
  }

  return (
    <div className="card bg-base-100 p-4">
      <button className="btn btn-secondary btn-sm self-end" onClick={() => startCall(peerId)}>Start video call</button>
      <div className="h-[55vh] overflow-y-auto">
        {error && <p className="text-error">{error.message}</p>}
        {data.map((m) => (
          <div key={m._id} className={`chat ${m.from === user._id ? 'chat-end' : 'chat-start'}`}>
            <div className="chat-bubble break-words">{m.text}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="join">
        <input aria-label="Message" className="input input-bordered join-item flex-1" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
        <button className="btn btn-primary join-item">Send</button>
      </form>
    </div>
  );
}
