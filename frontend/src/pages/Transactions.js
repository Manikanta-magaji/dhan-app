import React, { useEffect, useState } from 'react';
import { getTransactions, getAssets, getPersons, createTransaction } from '../services/api';
import DataTable from '../components/DataTable';

const TX_TYPES = ['deposit', 'withdrawal', 'interest', 'dividend', 'adjustment', 'buy', 'sell'];
const empty = { asset_id: '', date: '', type: 'deposit', amount: '', description: '' };

const fmt = (n) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n || 0);

export default function Transactions() {
  const [txns, setTxns] = useState([]);
  const [assets, setAssets] = useState([]);
  const [persons, setPersons] = useState([]);
  const [filterAsset, setFilterAsset] = useState('');
  const [filterType, setFilterType] = useState('');
  const [form, setForm] = useState(empty);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterAsset) params.asset_id = filterAsset;
      if (filterType) params.type = filterType;
      const [txRes, aRes, pRes] = await Promise.all([
        getTransactions(params), getAssets(), getPersons(),
      ]);
      setTxns(txRes.data);
      setAssets(aRes.data);
      setPersons(pRes.data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filterAsset, filterType]); // eslint-disable-line

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      asset_id: parseInt(form.asset_id, 10),
      date: form.date,
      type: form.type,
      amount: parseFloat(form.amount),
      description: form.description || null,
    };
    try {
      await createTransaction(payload);
      setForm(empty); setShowForm(false); load();
    } catch (err) { alert(err.response?.data?.detail || 'Error creating transaction'); }
  };

  const assetName = (id) => {
    const a = assets.find(x => x.id === id);
    if (!a) return id;
    const p = persons.find(x => x.id === a.person_id);
    return p ? `${a.name} (${p.name})` : a.name;
  };

  const columns = [
    { key: 'date', label: 'Date' },
    { key: 'asset_id', label: 'Asset', render: (v) => assetName(v) },
    { key: 'type', label: 'Type' },
    {
      key: 'amount', label: 'Amount',
      render: (v) => <span style={{ color: v < 0 ? '#ef4444' : '#10b981' }}>₹{fmt(v)}</span>,
    },
    { key: 'description', label: 'Description' },
  ];

  return (
    <div>
      <div style={styles.header}>
        <h2 style={styles.heading}>Transactions</h2>
        <button style={styles.btnPrimary} onClick={() => { setForm(empty); setShowForm(true); }}>+ Add Transaction</button>
      </div>

      <div style={styles.filters}>
        <select style={styles.filter} value={filterAsset} onChange={e => setFilterAsset(e.target.value)}>
          <option value="">All Assets</option>
          {assets.map(a => <option key={a.id} value={a.id}>{assetName(a.id)}</option>)}
        </select>
        <select style={styles.filter} value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          {TX_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {showForm && (
        <div style={styles.formCard}>
          <h3 style={styles.formTitle}>New Transaction</h3>
          <form onSubmit={handleSubmit}>
            {[
              { label: 'Asset *', field: (
                <select style={styles.input} required value={form.asset_id} onChange={e => setForm({ ...form, asset_id: e.target.value })}>
                  <option value="">Select asset</option>
                  {assets.map(a => <option key={a.id} value={a.id}>{assetName(a.id)}</option>)}
                </select>
              )},
              { label: 'Date *', field: <input type="date" style={styles.input} required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /> },
              { label: 'Type *', field: (
                <select style={styles.input} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  {TX_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              )},
              { label: 'Amount *', field: <input type="number" step="0.01" style={styles.input} required value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /> },
              { label: 'Description', field: <input style={styles.input} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /> },
            ].map(({ label, field }) => (
              <div key={label} style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 13, color: '#374151', marginBottom: 4 }}>{label}</label>
                {field}
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button style={styles.btnPrimary} type="submit">Create</button>
              <button style={styles.btnSecondary} type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? <p>Loading...</p> : <DataTable columns={columns} data={txns} pageSize={25} />}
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
  formCard: { background: '#fff', borderRadius: 8, padding: 20, marginBottom: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', maxWidth: 500 },
  formTitle: { margin: '0 0 16px', fontSize: 16 },
  input: { width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 14, boxSizing: 'border-box' },
};
