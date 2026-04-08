import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, Cell,
} from 'recharts';
import { getFYIncome, getFYIncomeBreakdown, projectIncome } from '../services/api';

const currentFY = () => {
  const d = new Date();
  return d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
};

const fmt = (n) => n !== null && n !== undefined
  ? `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)}`
  : '—';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function Reports() {
  const [fy, setFy] = useState(currentFY());
  const [income, setIncome] = useState(null);
  const [breakdown, setBreakdown] = useState([]);
  const [projection, setProjection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projLoading, setProjLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [incRes, brkRes] = await Promise.all([
          getFYIncome(fy), getFYIncomeBreakdown(fy),
        ]);
        setIncome(incRes.data);
        setBreakdown(brkRes.data.breakdown || []);
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    load();
  }, [fy]);

  const handleProject = async () => {
    setProjLoading(true);
    try {
      const res = await projectIncome({ fy_year: parseInt(fy, 10) + 1, months_remaining: 12 });
      setProjection(res.data);
    } catch (e) { console.error(e); }
    setProjLoading(false);
  };

  const fyOptions = [];
  for (let y = 2020; y <= currentFY() + 1; y++) fyOptions.push(y);

  const personChartData = (income?.by_person || []).map(p => ({
    name: p.name, interest: p.interest || 0, dividend: p.dividend || 0,
  }));

  const typeChartData = Object.entries(income?.by_type || {}).map(([type, val], i) => ({
    type: type.replace(/_/g, ' '), value: val, fill: COLORS[i % COLORS.length],
  }));

  return (
    <div>
      <div style={styles.header}>
        <h2 style={{ margin: 0, color: '#1a1a2e' }}>Income Reports</h2>
        <select style={styles.select} value={fy} onChange={e => setFy(e.target.value)}>
          {fyOptions.map(y => <option key={y} value={y}>FY {y}–{y + 1}</option>)}
        </select>
      </div>

      {loading ? <p>Loading...</p> : (
        <>
          <div style={styles.statsRow}>
            <StatCard title="Total Income" value={fmt(income?.total)} />
            <StatCard title="Interest" value={fmt(income?.interest)} />
            <StatCard title="Dividend" value={fmt(income?.dividend)} />
            <StatCard title="Persons" value={income?.by_person?.length || 0} />
          </div>

          <div style={styles.chartsRow}>
            <div style={styles.chartBox}>
              <h3 style={styles.chartTitle}>Income by Person (FY {fy}–{parseInt(fy) + 1})</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={personChartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                  <Tooltip formatter={v => fmt(v)} />
                  <Legend />
                  <Bar dataKey="interest" fill="#3b82f6" name="Interest" />
                  <Bar dataKey="dividend" fill="#10b981" name="Dividend" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={styles.chartBox}>
              <h3 style={styles.chartTitle}>Income by Asset Type</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={typeChartData} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                  <YAxis type="category" dataKey="type" tick={{ fontSize: 11 }} width={120} />
                  <Tooltip formatter={v => fmt(v)} />
                  <Bar dataKey="value">
                    {typeChartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={styles.chartsRow}>
            <div style={styles.tableBox}>
              <h3 style={styles.chartTitle}>Asset-level Breakdown</h3>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {['Asset', 'Person', 'Type', 'Interest', 'Dividend', 'Total'].map(h => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {breakdown.map((row, i) => (
                    <tr key={i} style={i % 2 ? { background: '#f9fafb' } : {}}>
                      <td style={styles.td}>{row.asset_name}</td>
                      <td style={styles.td}>{row.person_name}</td>
                      <td style={styles.td}>{(row.asset_type || '').replace(/_/g, ' ')}</td>
                      <td style={styles.td}>{fmt(row.interest)}</td>
                      <td style={styles.td}>{fmt(row.dividend)}</td>
                      <td style={styles.td}><strong>{fmt(row.total)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={styles.projBox}>
            <h3 style={styles.chartTitle}>Projection — FY {parseInt(fy) + 1}–{parseInt(fy) + 2}</h3>
            <button style={styles.btnPrimary} onClick={handleProject} disabled={projLoading}>
              {projLoading ? 'Calculating...' : 'Generate Projection'}
            </button>
            {projection && (
              <div style={{ marginTop: 16 }}>
                <p><strong>Projected Total:</strong> {fmt(projection.projected_total)}</p>
                <p style={{ color: '#6b7280', fontSize: 13 }}>Based on current assets and rates for the next 12 months.</p>
                {projection.by_asset && (
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        {['Asset', 'Type', 'Projected Income'].map(h => (
                          <th key={h} style={styles.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {projection.by_asset.map((r, i) => (
                        <tr key={i} style={i % 2 ? { background: '#f9fafb' } : {}}>
                          <td style={styles.td}>{r.asset_name}</td>
                          <td style={styles.td}>{(r.asset_type || '').replace(/_/g, ' ')}</td>
                          <td style={styles.td}>{fmt(r.projected_income)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div style={{ background: '#fff', borderRadius: 8, padding: '16px 20px', flex: 1, minWidth: 160, boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
      <p style={{ margin: '0 0 6px', fontSize: 13, color: '#6b7280' }}>{title}</p>
      <p style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>{value}</p>
    </div>
  );
}

const styles = {
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  select: { padding: '8px 12px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 14 },
  statsRow: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' },
  chartsRow: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' },
  chartBox: { background: '#fff', borderRadius: 8, padding: 20, flex: 1, minWidth: 300, boxShadow: '0 1px 4px rgba(0,0,0,0.07)' },
  tableBox: { background: '#fff', borderRadius: 8, padding: 20, flex: 1, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', overflowX: 'auto' },
  chartTitle: { margin: '0 0 12px', fontSize: 14, color: '#374151' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { textAlign: 'left', padding: '8px 12px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', fontWeight: 600 },
  td: { padding: '8px 12px', borderBottom: '1px solid #f0f0f0' },
  projBox: { background: '#fff', borderRadius: 8, padding: 20, marginBottom: 24, boxShadow: '0 1px 4px rgba(0,0,0,0.07)' },
  btnPrimary: { background: '#3b82f6', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
};
