import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, time, Photo, DataTable, Shell } from './common';

function Absensi() {
  const [rows, setRows] = useState([]);
  const [now, setNow] = useState(new Date());
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api('att/attendance/me').then(setRows).catch((e) => setMsg(e.message));
  useEffect(() => {
    load();
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    setBusy(true);
    try {
      await api('att/attendance', { method: 'POST', body: new FormData(form) });
      setMsg('Absen tersimpan'); form.reset(); load();
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  }
  return (
    <>
      <div className="clock">{now.toLocaleTimeString('id-ID')}<small>{now.toLocaleDateString('id-ID', { dateStyle: 'full' })}</small></div>
      <form onSubmit={submit}>
        <select name="type"><option value="MASUK">Absen masuk</option><option value="PULANG">Absen pulang</option></select>
        <input type="file" name="photo" accept="image/jpeg,image/png" capture="user" required />
        <button disabled={busy}>Kirim absen</button>
      </form>
      <p role="status">{msg}</p>
      <h2>Riwayat absen</h2>
      <DataTable rows={rows} columns={[
        { label: 'Waktu', render: (r) => time(r.createdAt) },
        { label: 'Jenis', render: (r) => r.type },
        { label: 'Foto', render: (r) => <Photo name={r.photo} /> },
      ]} />
    </>
  );
}
createRoot(document.getElementById('root')).render(<Shell title="Absensi WFH"><Absensi /></Shell>);
