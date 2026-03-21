import React, { useState, useEffect, useCallback } from 'react';
import { analyticsApi } from '../services/api';

function Dashboard() {
  const [netWorth, setNetWorth] = useState(null);
  const [allocation, setAllocation] = useState(null);
  const [income, setIncome] = useState(null);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const currentYear = new Date().getFullYear();
  const financialYear = new Date().getMonth() >= 3 ? currentYear : currentYear - 1;

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [netWorthRes, allocationRes, incomeRes, balancesRes] = await Promise.all([
        analyticsApi.getNetWorth(),
        analyticsApi.getAllocation(),
        analyticsApi.getIncome(financialYear),
        analyticsApi.getBalances(),
      ]);

      setNetWorth(netWorthRes.data);
      setAllocation(allocationRes.data);
      setIncome(incomeRes.data);
      setBalances(balancesRes.data);
      setError(null);
    } catch (err) {
      setError('Failed to load dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [financialYear]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  return (
    <div>
      <h2>Dashboard</h2>

      <div className="stat-grid">
        <div className="stat-card">
          <h3>Total Net Worth</h3>
          <div className="value">
            ₹{netWorth?.total_net_worth?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </div>
        </div>

        <div className="stat-card">
          <h3>Income ({income?.financial_year})</h3>
          <div className="value">
            ₹{income?.total_income?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </div>
        </div>

        <div className="stat-card">
          <h3>Equity Allocation</h3>
          <div className="value">{allocation?.equity_percentage?.toFixed(1)}%</div>
        </div>

        <div className="stat-card">
          <h3>Debt Allocation</h3>
          <div className="value">{allocation?.debt_percentage?.toFixed(1)}%</div>
        </div>
      </div>

      <div className="card">
        <h3>Net Worth by Person</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Person</th>
              <th>Net Worth</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(netWorth?.by_person || {}).map(([person, value]) => (
              <tr key={person}>
                <td>{person}</td>
                <td>₹{value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Asset Balances</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Asset</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {balances.map((balance) => (
              <tr key={balance.asset_id}>
                <td>{balance.asset_name}</td>
                <td>₹{balance.balance.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Dashboard;
