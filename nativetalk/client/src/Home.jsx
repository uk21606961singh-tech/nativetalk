import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from './api.js';

function People({ title, path, token, empty }) {
  const { data, error, isPending } = useQuery({ queryKey: [path.slice(1)], queryFn: () => api(path, { token }) });
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      {isPending && <p>Loading…</p>}
      {error && <p className="text-error">{error.message}</p>}
      {data?.length === 0 && <p>{empty}</p>}
      {data?.map((p) => (
        <Link key={p._id} to={`/chat/${p._id}`} className="flex justify-between bg-base-100 p-4 mb-2 rounded-box">
          <span className="font-semibold">{p.name}</span>
          <span>speaks {p.native}, learning {p.learning}</span>
        </Link>
      ))}
    </section>
  );
}

export default function Home({ session: { token, user } }) {
  return (
    <>
      <People title={`Native ${user.learning} speakers`} path="/partners" token={token} empty="No speakers yet. Invite a friend to sign up." />
      <People title="Your chats" path="/contacts" token={token} empty="Messages you exchange will appear here." />
    </>
  );
}
