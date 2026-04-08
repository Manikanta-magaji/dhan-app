import React, { useEffect, useState } from 'react';
import { getAssets, getHoldings, getLatestPrice } from '../services/api';
import DataTable from '../components/DataTable';

const fmt = (n) => n !== null && n !== undefined
  ? `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)}`
  : '—';

const pct = (n) => n !== null && n !== undefined
  ? <span style={{ color: n >= 0 ? '#10b981' : '#ef4444' }}>{n >= 0 ? '+' : ''}{n.toFixed(2)}%</span>
  : '—';

export default function Portfolio() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const aRes = await getAssets({ type: 'equity_account' });
        const equityAssets = aRes.data;

        const allRows = [];
        for (const asset of equityAssets) {
          const hRes = await getHoldings(asset.id);
          for (const h of hRes.data) {
            let currentPrice = null;
            let marketValue = null;
            let unrealizedGain = null;
            let unrealizedGainPct = null;
            try {
              const pRes = await getLatestPrice(h.symbol);
              currentPrice = pRes.data.price;
              marketValue = currentPrice * h.quantity;
              const costBasis = h.avg_price * h.quantity;
              unrealizedGain = marketValue - costBasis;
              unrealizedGainPct = costBasis > 0 ? (unrealizedGain / costBasis) * 100 : null;
            } catch { /* no price data */ }

            allRows.push({
              symbol: h.symbol,
              asset_name: asset.name,
              quantity: h.quantity,
              avg_price: h.avg_price,
              current_price: currentPrice,
              market_value: marketValue,
              unrealized_gain: unrealizedGain,
              unrealized_gain_pct: unrealizedGainPct,
            });
          }
        }
        setRows(allRows);
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    load();
  }, []);

  const totals = rows.reduce((acc, r) => ({
    market_value: acc.market_value + (r.market_value || 0),
    cost_basis: acc.cost_basis + r.avg_price * r.quantity,
    unrealized_gain: acc.unrealized_gain + (r.unrealized_gain || 0),
  }), { market_value: 0, cost_basis: 0, unrealized_gain: 0 });

  const totalGainPct = totals.cost_basis > 0
    ? (totals.unrealized_gain / totals.cost_basis) * 100 : 0;

  const columns = [
    { key: 'symbol', label: 'Symbol' },
    { key: 'asset_name', label: 'Account' },
    { key: 'quantity', label: 'Qty', render: v => new Intl.NumberFormat('en-IN').format(v) },
    { key: 'avg_price', label: 'Avg Price', render: v => fmt(v) },
    { key: 'current_price', label: 'Market Price', render: v => fmt(v) },
    { key: 'market_value', label: 'Market Value', render: v => fmt(v) },
    { key: 'unrealized_gain', label: 'Unrealized P&L', render: (v) => fmt(v) },
    { key: 'unrealized_gain_pct', label: 'P&L %', render: (v) => pct(v) },
  ];

  return (
    <div>
      <h2 style={{ margin: '0 0 20px', color: '#1a1a2e' }}>Equity Portfolio</h2>

      {!loading && rows.length > 0 && (
        <div style={styles.summaryRow}>
          <SummaryCard title="Market Value" value={fmt(totals.market_value)} />
          <SummaryCard title="Cost Basis" value={fmt(totals.cost_basis)} />
          <SummaryCard title="Unrealized P&L" value={fmt(totals.unrealized_gain)} sub={`${totalGainPct >= 0 ? '+' : ''}${totalGainPct.toFixed(2)}%`} gainColor={totalGainPct >= 0 ? '#10b981' : '#ef4444'} />
        </div>
      )}

      {loading ? <p>Loading...</p> : rows.length === 0
        ? <p style={{ color: '#6b7280' }}>No equity holdings found. Add an equity account and holdings to see data here.</p>
        : <DataTable columns={columns} data={rows} pageSize={25} />
      }
    </div>
  );
}

function SummaryCard({ title, value, sub, gainColor }) {
  return (
    <div style={styles.card}>
      <p style={styles.cardTitle}>{title}</p>
      <p style={styles.cardValue}>{value}</p>
      {sub && <p style={{ margin: 0, fontSize: 13, color: gainColor || '#6b7280' }}>{sub}</p>}
    </div>
  );
}

const styles = {
  summaryRow: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' },
  card: {
    background: '#fff', borderRadius: 8, padding: '16px 20px', flex: 1, minWidth: 180,
    boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
  },
  cardTitle: { margin: '0 0 6px', fontSize: 13, color: '#6b7280' },
  cardValue: { margin: '0 0 2px', fontSize: 22, fontWeight: 700, color: '#1a1a2e' },
};
