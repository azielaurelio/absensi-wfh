import { useState } from 'react';
import './style.css';

export async function api(url, { method = 'GET', body } = {}) {
  const form = body instanceof FormData;
  const res = await fetch('/api/' + url, {
    method,
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, ...(body && !form && { 'Content-Type': 'application/json' }) },
    body: form ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error([data.message || 'Server tidak bisa dihubungi'].flat().join(', '));
  return data;
}

export const time = (v) => new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export const Photo = ({ name }) => (
  <a href={`/api/att/uploads/${name}`} target="_blank"><img src={`/api/att/uploads/${name}`} alt="Bukti kerja" /></a>
);

export function DataTable({ columns, rows }) {
  if (!rows.length) return <p>Belum ada data.</p>;
  return (
    <div className="scroll"><table>
      <thead><tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}>{columns.map((c) => <td key={c.label}>{c.render(r)}</td>)}</tr>)}</tbody>
    </table></div>
  );
}

export function Shell({ title, admin, children }) {
  const key = 'user';
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem(key)));
  const [error, setError] = useState('');
  const logout = () => { localStorage.clear(); setUser(null); };
  async function login(e) {
    e.preventDefault();
    try {
      const data = await api('emp/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      if (admin && data.user.role !== 'ADMIN') throw new Error('Khusus admin HRD');
      localStorage.setItem('token', data.token);
      localStorage.setItem(key, JSON.stringify(data.user));
      setError(''); setUser(data.user);
    } catch (err) { setError(err.message); }
  }
  if (!user || (admin && user.role !== 'ADMIN'))
    return (
      <form className="login" onSubmit={login}>
        <h1>{title}</h1>
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password" required />
        <button>Masuk</button>
        <p className="error">{error}</p>
      </form>
    );
  return (
    <>
      <header><b>{title}</b><span>{user.name} <button onClick={logout}>Keluar</button></span></header>
      <main>{children}</main>
    </>
  );
}
