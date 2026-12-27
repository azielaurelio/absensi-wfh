import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, time, Photo, DataTable, Shell } from './common';

const empty = { nik: '', name: '', email: '', position: '', password: '', role: 'EMPLOYEE', active: true };
const fields = { nik: 'NIK', name: 'Nama', email: 'Email', position: 'Jabatan', password: 'Password' };

function Hrd() {
  const [employees, setEmployees] = useState([]);
  const [logs, setLogs] = useState([]);
  const [date, setDate] = useState('');
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState('');
  const fail = (e) => setMsg(e.message);
  const load = () => api('emp/employees').then(setEmployees).catch(fail);
  const loadLogs = () => api(`att/attendance?date=${date}`).then(setLogs).catch(fail);
  useEffect(() => { load(); }, []);
  useEffect(() => { loadLogs(); }, [date]);

  async function save(e) {
    e.preventDefault();
    const { id, password, ...data } = form;
    try {
      await api(id ? `emp/employees/${id}` : 'emp/employees', { method: id ? 'PUT' : 'POST', body: { ...data, ...(password && { password }) } });
      setForm(empty); setMsg('Data karyawan tersimpan'); load();
    } catch (err) { fail(err); }
  }
  const deactivate = (r) => window.confirm(`Nonaktifkan ${r.name}?`) &&
    api(`emp/employees/${r.id}`, { method: 'DELETE' }).then(load).catch(fail);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <h2>{form.id ? 'Ubah karyawan' : 'Tambah karyawan'}</h2>
      <form onSubmit={save}>
        {Object.entries(fields).map(([k, label]) => (
          <input key={k} placeholder={k === 'password' && form.id ? 'Password baru (opsional)' : label}
            type={k === 'password' || k === 'email' ? k : 'text'} value={form[k]} onChange={set(k)}
            required={k !== 'password' || !form.id} />
        ))}
        <select value={form.role} onChange={set('role')}><option value="EMPLOYEE">Karyawan</option><option value="ADMIN">Admin HRD</option></select>
        <label><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Aktif</label>
        <button>Simpan karyawan</button>
        {form.id && <button type="button" onClick={() => setForm(empty)}>Batal</button>}
      </form>
      <p role="status">{msg}</p>
      <DataTable rows={employees} columns={[
        { label: 'NIK', render: (r) => r.nik },
        { label: 'Nama', render: (r) => r.name },
        { label: 'Email', render: (r) => r.email },
        { label: 'Jabatan', render: (r) => r.position },
        { label: 'Status', render: (r) => (r.active ? 'Aktif' : 'Nonaktif') },
        { label: 'Aksi', render: (r) => <><button onClick={() => setForm({ ...r, password: '' })}>Ubah</button> {r.active && <button onClick={() => deactivate(r)}>Nonaktifkan</button>}</> },
      ]} />
      <h2>Absensi karyawan</h2>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} /> <button onClick={loadLogs}>Muat ulang</button>
      <DataTable rows={logs} columns={[
        { label: 'Nama', render: (r) => r.employee.name },
        { label: 'Waktu', render: (r) => time(r.createdAt) },
        { label: 'Jenis', render: (r) => r.type },
        { label: 'Foto', render: (r) => <Photo name={r.photo} /> },
      ]} />
    </>
  );
}
createRoot(document.getElementById('root')).render(<Shell title="Monitoring Karyawan" admin><Hrd /></Shell>);
