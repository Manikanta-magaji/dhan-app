import React, { useEffect, useState } from 'react';
import {
  getAssets, getPersons, createAsset, updateAsset, deleteAsset,
  getTransactions, generateInterest,
} from '../services/api';
import DataTable from '../components/DataTable';

const ASSET_TYPES = [
  'savings_account', 'fd', 'rd', 'ppf', 'nps', 'bonds',
  'equity_account', 'mutual_fund_account', 'real_estate', 'other',
];

const empty = {
  name: '', type: 'savings_account', person_id: '', institution: '',
  currency: 'INR', start_date: '', end_date: '', metadata: '{}',
};

const fmt = (n) => n !== undefined && n !== null
  ? `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)}`
  : '—';

export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [persons, setPersons] = useState([]);
  const [balances, setBalances] = useState({});
  const [filterPerson, setFilterPerson] = useState('');
  const [filterType, setFilterType] = useState('');
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [metaError, setMetaError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterPerson) params.person_id = filterPerson;
      if (filterType) params.type = filterType;
      const [aRes, pRes] = await Promise.all([
        getAssets(params),
        getPersons(),
      ]);
      setPersons(pRes.data);
      const list = aRes.data;
      setAssets(list);

      // fetch balances for each asset
      const balMap = {};
      await Promise.all(list.map(async a => {
        try {
          const txRes = await getTransactions({ asset_id: a.id });
          balMap[a.id] = txRes.data.reduce((s, t) => s + t.amount, 0);
        } catch { balMap[a.id] = 0; }
      }));
      setBalances(balMap);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filterPerson, filterType]); // eslint-disable-line

  const handleSubmit = async (e) => {
    e.preventDefault();
    let meta;
    try { meta = JSON.parse(form.metadata || '{}'); setMetaError(''); }
    catch { setMetaError('Invalid JSON in metadata'); return; }

    const payload = {
      name: form.name, type: form.type,
      person_id: parseInt(form.person_id, 10),
      institution: form.institution || null,
      currency: form.currency,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      metadata: meta,
    };
    try {
      if (editId) { await updateAsset(editId, payload); }
      else { await createAsset(payload); }
      setForm(empty); setEditId(null); setShowForm(false); load();
    } catch (err) { alert(err.response?.data?.detail || 'Error saving asset'); }
  };

  const handleEdit = (row) => {
    setForm({
      name: row.name, type: row.type, person_id: String(row.person_id),
      institution: row.institution || '', currency: row.currency,
      start_date: row.start_date || '', end_date: row.end_date || '',
      metadata: JSON.stringify(row.metadata || {}, null, 2),
    });
    setEditId(row.id); setShowForm(true);
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete asset "${row.name}"?`)) return;
    try { await deleteAsset(row.id); load(); }
    catch (err) { alert(err.response?.data?.detail || 'Cannot delete asset'); }
  };

  const handleGenerateInterest = async (row) => {
    const year = new Date().getFullYear();
    const month = new Date().getMonth() + 1;
    try {
      const res = await generateInterest(row.id, { year, month });
      alert(`Interest generated: ₹${res.data.amount}`);
      load();
    } catch (err) { alert(err.response?.data?.detail || 'Cannot generate interest'); }
  };

  const personName = (id) => persons.find(p => p.id === id)?.name || id;

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'type', label: 'Type', render: v => v.replace(/_/g, ' ') },
    { key: 'person_id', label: 'Person', render: (v) => personName(v) },
    { key: 'institution', label: 'Institution' },
    { key: 'balance', label: 'Balance', render: (_, row) => fmt(balances[row.id]) },
    { key: 'currency', label: 'Currency' },
    {
      key: 'actions', label: '', render: (_, row) => (
        <span>
          <button style={styles.btnLink} onClick={() => handleEdit(row)}>Edit</button>
          {['fd', 'rd', 'ppf', 'bonds'].includes(row.type) && (
            <button style={{ ...styles.btnLink, color: '#10b981' }} onClick={() => handleGenerateInterest(row)}>Interest</button>
          )}
          <button style={{ ...styles.btnLink, color: '#ef4444' }} onClick={() => handleDelete(row)}>Delete</button>
        </span>
      ),
    },
  ];

  return (
    <div>
      <div style={styles.header}>
        <h2 style={styles.heading}>Assets</h2>
        <button style={styles.btnPrimary} onClick={() => { setForm(empty); setEditId(null); setShowForm(true); }}>+ Add Asset</button>
      </div>

      <div style={styles.filters}>
        <select style={styles.filter} value={filterPerson} onChange={e => setFilterPerson(e.target.value)}>
          <option value="">All Persons</option>
          {persons.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select style={styles.filter} value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          {ASSET_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {showForm && (
        <div style={styles.formCard}>
          <h3 style={styles.formTitle}>{editId ? 'Edit Asset' : 'New Asset'}</h3>
          <form onSubmit={handleSubmit}>
            <FieldRow label="Name *">
              <input style={styles.input} required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </FieldRow>
            <FieldRow label="Person *">
              <select style={styles.input} required value={form.person_id} onChange={e => setForm({ ...form, person_id: e.target.value })}>
                <option value="">Select person</option>
                {persons.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FieldRow>
            <FieldRow label="Type *">
              <select style={styles.input} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                {ASSET_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
              </select>
            </FieldRow>
            <FieldRow label="Institution">
              <input style={styles.input} value={form.institution} onChange={e => setForm({ ...form, institution: e.target.value })} />
            </FieldRow>
            <FieldRow label="Currency">
              <input style={styles.input} value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} />
            </FieldRow>
            <FieldRow label="Start Date">
              <input type="date" style={styles.input} value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
            </FieldRow>
            <FieldRow label="Maturity Date">
              <input type="date" style={styles.input} value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
            </FieldRow>
            <FieldRow label="Metadata (JSON)">
              <textarea style={{ ...styles.input, height: 80, fontFamily: 'monospace', fontSize: 12 }}
                value={form.metadata} onChange={e => setForm({ ...form, metadata: e.target.value })} />
              {metaError && <small style={{ color: 'red' }}>{metaError}</small>}
            </FieldRow>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button style={styles.btnPrimary} type="submit">{editId ? 'Update' : 'Create'}</button>
              <button style={styles.btnSecondary} type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? <p>Loading...</p> : <DataTable columns={columns} data={assets} pageSize={20} />}
    </div>
  );
}

function FieldRow({ label, children }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 13, color: '#374151', marginBottom: 4 }}>{label}</label>
      {children}
    </div>
  );
}

const styles = {
  heading: { margin: 0, color: '#1a1a2e' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  filters: { display: 'flex', gap: 12, marginBottom: 16 },
  filter: { padding: '7px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 14 },
  btnPrimary: { background: '#3b82f6', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnSecondary: { background: '#e5e7eb', color: '#374151', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnLink: { background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: 13, marginRight: 8, padding: 0 },
  formCard: { background: '#fff', borderRadius: 8, padding: 20, marginBottom: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', maxWidth: 540 },
  formTitle: { margin: '0 0 16px', fontSize: 16 },
  input: { width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 14, boxSizing: 'border-box' },
};
