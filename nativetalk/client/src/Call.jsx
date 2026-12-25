import { createContext, useContext, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

const CallContext = createContext(() => {});
export const useCall = () => useContext(CallContext);
const rtcConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

function Video({ stream, muted }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.srcObject = stream; }, [stream]);
  return <video ref={ref} autoPlay playsInline muted={muted} className="w-full rounded-box bg-black" />;
}

// ring -> accept -> offer -> answer, with ICE candidates alongside
export default function CallProvider({ socket, children }) {
  const [call, setCall] = useState(null); // { peer, status }
  const [local, setLocal] = useState(null);
  const [remote, setRemote] = useState(null);
  const peer = useRef(null);
  const pc = useRef(null);
  const media = useRef(null);
  const queue = useRef(Promise.resolve());

  const signal = (type, payload) => socket.emit('signal', { to: peer.current, type, payload });

  function cleanup() {
    pc.current?.close();
    media.current?.getTracks().forEach((t) => t.stop());
    pc.current = media.current = peer.current = null;
    setCall(null);
    setLocal(null);
    setRemote(null);
  }

  function hangUp() {
    if (peer.current) signal('end');
    cleanup();
  }

  async function connect() {
    const target = peer.current;
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    if (peer.current !== target) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error('Call was cancelled');
    }
    const conn = new RTCPeerConnection(rtcConfig);
    stream.getTracks().forEach((t) => conn.addTrack(t, stream));
    conn.onicecandidate = (e) => e.candidate && signal('ice', e.candidate);
    conn.ontrack = (e) => setRemote(e.streams[0]);
    pc.current = conn;
    media.current = stream;
    setLocal(stream);
  }

  function fail() {
    toast.error('Call failed. Check camera and microphone access.');
    hangUp();
  }

  async function onSignal({ from, type, payload }) {
    if (type === 'ring') {
      if (peer.current) return socket.emit('signal', { to: from, type: 'end' });
      peer.current = from;
      return setCall({ status: 'incoming' });
    }
    if (from !== peer.current) return;
    if (type === 'end') {
      toast('Call ended');
      return cleanup();
    }
    if (type === 'accept') {
      await connect();
      await pc.current.setLocalDescription(await pc.current.createOffer());
      signal('offer', pc.current.localDescription);
      setCall({ status: 'live' });
    }
    if (type === 'offer') {
      await pc.current.setRemoteDescription(payload);
      await pc.current.setLocalDescription(await pc.current.createAnswer());
      signal('answer', pc.current.localDescription);
    }
    if (type === 'answer') await pc.current.setRemoteDescription(payload);
    if (type === 'ice') await pc.current?.addIceCandidate(payload);
  }

  useEffect(() => {
    // Process signals one at a time so ICE never overtakes the offer or answer
    const listener = (data) => { queue.current = queue.current.then(() => onSignal(data)).catch(fail); };
    socket.on('signal', listener);
    return () => {
      socket.off('signal', listener);
      hangUp();
    };
  }, [socket]);

  function start(id) {
    if (peer.current) return;
    peer.current = id;
    setCall({ status: 'calling' });
    signal('ring');
  }

  async function accept() {
    try {
      setCall({ status: 'live' });
      await connect();
      signal('accept');
    } catch {
      fail();
    }
  }

  return (
    <CallContext.Provider value={start}>
      {call && (
        <div className="card bg-base-100 p-4 mb-4 gap-2">
          <p>{{ incoming: 'Incoming video call', calling: 'Calling…', live: 'In call' }[call.status]}</p>
          <div className="grid grid-cols-2 gap-2">
            {local && <Video stream={local} muted />}
            {remote && <Video stream={remote} />}
          </div>
          {call.status === 'incoming' && <button className="btn btn-success" onClick={accept}>Accept</button>}
          <button className="btn btn-error" onClick={hangUp}>{call.status === 'incoming' ? 'Decline' : 'Hang up'}</button>
        </div>
      )}
      {children}
    </CallContext.Provider>
  );
}
