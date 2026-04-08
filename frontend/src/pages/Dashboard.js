import React, { useEffect, useState } from 'react';
import {
  LineChart, Line, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { getNetWorth, getAllocation, getFYIncome, getNetWorthHistory } from '../services/api';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

const currentFY = () => {
  const d = new Date();
  return d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
};

const fmt = (n) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n || 0);

export default function Dashboard() {
  const [nw, setNw] = useState(null);
  const [alloc, setAlloc] = useState([]);
  const [income, setIncome] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fy = currentFY();
    Promise.all([
      getNetWorth(), getAllocation(), getFYIncome(fy), getNetWorthHistory({ months: 12 }),
    ]).then(([nwRes, allocRes, incRes, histRes]) => {
      setNw(nwRes.data);
      setAlloc(allocRes.data.allocations || []);
      setIncome(incRes.data);
      setHistory(histRes.data.data || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;

  const fy = currentFY();

  return (
    <div>
      <h2 style={styles.heading}>Dashboard</h2>

      <div style={styles.statsRow}>
        <StatCard title="Net Worth" value={`₹${fmt(nw?.total)}`} color="#3b82f6" />
        <StatCard title={`FY ${fy}-${fy + 1} Income`} value={`₹${fmt(income?.total)}`} color="#10b981" />
        {nw?.by_asset_type?.filter(a => ['equity_account', 'mutual_fund_account'].includes(a.type))
          .reduce((acc, a) => acc + a.value, 0) > 0 && (
          <StatCard
            title="Portfolio Value"
            value={`₹${fmt(nw?.by_asset_type?.filter(a => ['equity_account', 'mutual_fund_account'].includes(a.type)).reduce((s, a) => s + a.value, 0))}`}
            color="#8b5cf6"
          />
        )}
      </div>

      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <h3 style={styles.chartTitle}>Net Worth Trend (12 months)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={history}>
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(0, 7)} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 100000).toFixed(1)}L`} />
              <Tooltip formatter={(v) => `₹${fmt(v)}`} />
              <Line type="monotone" dataKey="net_worth" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div style={styles.chartBox}>
          <h3 style={styles.chartTitle}>Asset Allocation</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={alloc} dataKey="value" nameKey="type" outerRadius={80} label={({ type, percentage }) => `${type} ${percentage}%`}>
                {alloc.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => `₹${fmt(v)}`} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div style={styles.chartBox}>
          <h3 style={styles.chartTitle}>Income by Person (FY {fy}-{fy + 1})</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={income?.by_person || []}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
              <Tooltip formatter={(v) => `₹${fmt(v)}`} />
              <Legend />
              <Bar dataKey="interest" fill="#3b82f6" name="Interest" />
              <Bar dataKey="dividend" fill="#10b981" name="Dividend" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <h3 style={styles.chartTitle}>Net Worth by Person</h3>
          {nw?.by_person?.map(p => (
            <div key={p.person_id} style={styles.personRow}>
              <span>{p.name}</span>
              <strong>₹{fmt(p.net_worth)}</strong>
            </div>
          ))}
        </div>
        <div style={styles.chartBox}>
          <h3 style={styles.chartTitle}>Net Worth by Asset Type</h3>
          {nw?.by_asset_type?.map(a => (
            <div key={a.type} style={styles.personRow}>
              <span>{a.type.replace(/_/g, ' ')}</span>
              <strong>₹{fmt(a.value)}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, color }) {
  return (
    <div style={{ ...styles.statCard, borderTop: `4px solid ${color}` }}>
      <p style={styles.statTitle}>{title}</p>
      <p style={{ ...styles.statValue, color }}>{value}</p>
    </div>
  );
}

const styles = {
  heading: { marginTop: 0, marginBottom: 20, color: '#1a1a2e' },
  statsRow: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' },
  statCard: {
    background: '#fff', borderRadius: 8, padding: '16px 20px', minWidth: 180,
    flex: 1, boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
  },
  statTitle: { margin: '0 0 6px', color: '#666', fontSize: 13 },
  statValue: { margin: 0, fontSize: 24, fontWeight: 700 },
  chartsRow: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' },
  chartBox: {
    background: '#fff', borderRadius: 8, padding: 20, flex: 1, minWidth: 280,
    boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
  },
  chartTitle: { margin: '0 0 12px', fontSize: 14, color: '#374151' },
  personRow: {
    display: 'flex', justifyContent: 'space-between', padding: '8px 0',
    borderBottom: '1px solid #f0f0f0', fontSize: 14,
  },
};
