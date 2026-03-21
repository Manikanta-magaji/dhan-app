import React, { useState, useEffect } from 'react';
import { transactionsApi, assetsApi } from '../services/api';

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [formData, setFormData] = useState({
    asset_id: '',
    date: new Date().toISOString().split('T')[0],
    type: 'deposit',
    amount: '',
    description: '',
  });

  const transactionTypes = [
    'deposit',
    'withdrawal',
    'interest',
    'dividend',
    'buy',
    'sell',
    'repayment',
    'transfer',
    'fee',
    'tax',
    'adjustment',
    'default',
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [transactionsRes, assetsRes] = await Promise.all([
        transactionsApi.getAll(),
        assetsApi.getAll(),
      ]);
      setTransactions(transactionsRes.data);
      setAssets(assetsRes.data);
      setError(null);
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        asset_id: parseInt(formData.asset_id),
        amount: parseFloat(formData.amount),
      };
      
      if (editingTransaction) {
        await transactionsApi.update(editingTransaction.id, data);
      } else {
        await transactionsApi.create(data);
      }
      
      setFormData({
        asset_id: '',
        date: new Date().toISOString().split('T')[0],
        type: 'deposit',
        amount: '',
        description: '',
      });
      setShowForm(false);
      setEditingTransaction(null);
      loadData();
    } catch (err) {
      setError(editingTransaction ? 'Failed to update transaction' : 'Failed to create transaction');
      console.error(err);
    }
  };

  const handleEdit = (transaction) => {
    setEditingTransaction(transaction);
    setFormData({
      asset_id: transaction.asset_id.toString(),
      date: transaction.date,
      type: transaction.type,
      amount: transaction.amount.toString(),
      description: transaction.description || '',
    });
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    setEditingTransaction(null);
    setShowForm(false);
    setFormData({
      asset_id: '',
      date: new Date().toISOString().split('T')[0],
      type: 'deposit',
      amount: '',
      description: '',
    });
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await transactionsApi.delete(id);
        loadData();
      } catch (err) {
        setError('Failed to delete transaction');
        console.error(err);
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading transactions...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>Transactions</h2>
        <button className="btn btn-primary" onClick={() => {
          if (showForm) {
            handleCancelEdit();
          } else {
            setShowForm(true);
          }
        }}>
          {showForm ? 'Cancel' : 'Add Transaction'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {showForm && (
        <div className="card">
          <h3>{editingTransaction ? 'Edit Transaction' : 'Add New Transaction'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Asset *</label>
              <select
                value={formData.asset_id}
                onChange={(e) => setFormData({ ...formData, asset_id: e.target.value })}
                required
              >
                <option value="">Select Asset</option>
                {assets.map((asset) => (
                  <option key={asset.id} value={asset.id}>
                    {asset.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Date *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Type *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                required
              >
                {transactionTypes.map((type) => (
                  <option key={type} value={type}>
                    {type.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Amount * (positive for income/deposits, negative for expenses/withdrawals)</label>
              <input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              {editingTransaction ? 'Update Transaction' : 'Create Transaction'}
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Asset</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => {
              const asset = assets.find((a) => a.id === transaction.asset_id);
              return (
                <tr key={transaction.id}>
                  <td>{transaction.date}</td>
                  <td>{asset?.name || '-'}</td>
                  <td>{transaction.type}</td>
                  <td style={{ color: transaction.amount >= 0 ? 'green' : 'red' }}>
                    ₹{transaction.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </td>
                  <td>{transaction.description || '-'}</td>
                  <td>
                    <button
                      className="btn btn-primary"
                      onClick={() => handleEdit(transaction)}
                      style={{ padding: '5px 10px', fontSize: '12px', marginRight: '5px' }}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleDelete(transaction.id)}
                      style={{ padding: '5px 10px', fontSize: '12px' }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Transactions;
