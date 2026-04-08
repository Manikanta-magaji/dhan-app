import React, { useEffect, useState } from 'react';
import { getPersons, createPerson, updatePerson, deletePerson, getNetWorth } from '../services/api';
import DataTable from '../components/DataTable';

const empty = { name: '', relationship: '', notes: '' };

export default function Persons() {
  const [persons, setPersons] = useState([]);
  const [nwMap, setNwMap] = useState({});
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, nwRes] = await Promise.all([getPersons(), getNetWorth()]);
      setPersons(pRes.data);
      const map = {};
      (nwRes.data.by_person || []).forEach(p => { map[p.person_id] = p.net_worth; });
      setNwMap(map);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) { await updatePerson(editId, form); }
      else { await createPerson(form); }
      setForm(empty); setEditId(null); setShowForm(false);
      load();
    } catch (err) { alert(err.response?.data?.detail || 'Error saving person'); }
  };

  const handleEdit = (row) => {
    setForm({ name: row.name, relationship: row.relationship || '', notes: row.notes || '' });
    setEditId(row.id); setShowForm(true);
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete ${row.name}?`)) return;
    try { await deletePerson(row.id); load(); }
    catch (err) { alert(err.response?.data?.detail || 'Cannot delete person with assets'); }
  };

  const fmt = (n) => n ? `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)}` : '—';

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'relationship', label: 'Relationship' },
    { key: 'notes', label: 'Notes' },
    { key: 'net_worth', label: 'Net Worth', render: (_, row) => fmt(nwMap[row.id]) },
    {
      key: 'actions', label: '', render: (_, row) => (
        <span>
          <button style={styles.btnLink} onClick={() => handleEdit(row)}>Edit</button>
          <button style={{ ...styles.btnLink, color: '#ef4444' }} onClick={() => handleDelete(row)}>Delete</button>
        </span>
      ),
    },
  ];

  return (
    <div>
      <div style={styles.header}>
        <h2 style={styles.heading}>Persons</h2>
        <button style={styles.btnPrimary} onClick={() => { setForm(empty); setEditId(null); setShowForm(true); }}>+ Add Person</button>
      </div>

      {showForm && (
        <div style={styles.formCard}>
          <h3 style={styles.formTitle}>{editId ? 'Edit Person' : 'New Person'}</h3>
          <form onSubmit={handleSubmit}>
            <div style={styles.row}>
              <label style={styles.label}>Name *</label>
              <input style={styles.input} required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div style={styles.row}>
              <label style={styles.label}>Relationship</label>
              <select style={styles.input} value={form.relationship} onChange={e => setForm({ ...form, relationship: e.target.value })}>
                <option value="">—</option>
                {['self', 'spouse', 'child', 'parent', 'sibling', 'other'].map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div style={styles.row}>
              <label style={styles.label}>Notes</label>
              <input style={styles.input} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button style={styles.btnPrimary} type="submit">{editId ? 'Update' : 'Create'}</button>
              <button style={styles.btnSecondary} type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? <p>Loading...</p> : <DataTable columns={columns} data={persons} pageSize={20} />}
    </div>
  );
}

const styles = {
  heading: { margin: 0, color: '#1a1a2e' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  btnPrimary: { background: '#3b82f6', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnSecondary: { background: '#e5e7eb', color: '#374151', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnLink: { background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: 13, marginRight: 8, padding: 0 },
  formCard: { background: '#fff', borderRadius: 8, padding: 20, marginBottom: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', maxWidth: 500 },
  formTitle: { margin: '0 0 16px', fontSize: 16 },
  row: { marginBottom: 12 },
  label: { display: 'block', fontSize: 13, color: '#374151', marginBottom: 4 },
  input: { width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 14, boxSizing: 'border-box' },
};
