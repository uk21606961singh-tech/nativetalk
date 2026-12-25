import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from './api.js';

const languages = ['English', 'Hindi', 'Bengali', 'Spanish', 'French', 'German', 'Japanese'];

export default function Auth({ onAuth }) {
  const [signup, setSignup] = useState(false);
  const submit = useMutation({
    mutationFn: (body) => api(signup ? '/signup' : '/login', { body }),
    onSuccess: onAuth,
    onError: (e) => toast.error(e.message),
  });

  function onSubmit(e) {
    e.preventDefault();
    submit.mutate(Object.fromEntries(new FormData(e.target)));
  }

  const input = 'input input-bordered w-full';
  return (
    <form onSubmit={onSubmit} className="card bg-base-100 p-6 gap-3">
      <h1 className="text-2xl font-bold">Practise with native speakers</h1>
      {signup && <input name="name" placeholder="Name" required className={input} />}
      <input name="email" type="email" placeholder="Email" required className={input} />
      <input name="password" type="password" placeholder="Password" minLength={8} required className={input} />
      {signup && ['native', 'learning'].map((field) => (
        <label key={field} className="form-control">
          {field === 'native' ? 'You speak' : 'You are learning'}
          <select name={field} className="select select-bordered" defaultValue={field === 'native' ? 'Hindi' : 'English'}>
            {languages.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
      ))}
      <button className="btn btn-primary" disabled={submit.isPending}>{signup ? 'Create account' : 'Log in'}</button>
      <button type="button" className="link" onClick={() => setSignup(!signup)}>
        {signup ? 'I already have an account' : 'I need an account'}
      </button>
    </form>
  );
}
