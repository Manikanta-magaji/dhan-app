import React, { useState, useEffect } from 'react';
import { interestApi, assetsApi } from '../services/api';

function InterestCalculator() {
  const [assets, setAssets] = useState([]);
  const [selectedAsset, setSelectedAsset] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    loadFixedIncomeAssets();
  }, []);

  const loadFixedIncomeAssets = async () => {
    try {
      const response = await assetsApi.getAll();
      const fixedIncomeAssets = response.data.filter(asset =>
        ['fixed_deposit', 'recurring_deposit', 'bond'].includes(asset.type)
      );
      setAssets(fixedIncomeAssets);
    } catch (err) {
      setError('Failed to load assets');
      console.error(err);
    }
  };

  const handlePreview = async () => {
    if (!selectedAsset) {
      setError('Please select an asset');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      
      const [calcResponse, assetResponse] = await Promise.all([
        interestApi.calculate(selectedAsset, {
          from_date: fromDate || null,
          to_date: toDate || null,
          generate: false,   // Just preview
        }),
        assetsApi.getById(selectedAsset)
      ]);
      
      setPreview({
        ...calcResponse.data,
        asset_details: assetResponse.data
      });
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to calculate interest');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedAsset) {
      setError('Please select an asset');
      return;
    }

    if (!window.confirm('This will create interest transactions. Continue?')) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      
      const [calcResponse, assetResponse] = await Promise.all([
        interestApi.calculate(selectedAsset, {
          from_date: fromDate || null,
          to_date: toDate || null,
          generate: true,  // Create transactions
        }),
        assetsApi.getById(selectedAsset)
      ]);
      
      setPreview({
        ...calcResponse.data,
        asset_details: assetResponse.data
      });
      setSuccess(`Successfully created ${calcResponse.data.transactions_created} interest transaction(s)`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate interest');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCalculateAll = async () => {
    if (!window.confirm('This will calculate and create interest transactions for ALL fixed income assets. Continue?')) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      
      const response = await interestApi.calculateAll({
        from_date: fromDate || null,
        to_date: toDate || null,
        generate: true,
      });
      
      const totalTransactions = response.data.reduce((sum, r) => sum + r.transactions_created, 0);
      const totalInterest = response.data.reduce((sum, r) => sum + r.total_interest, 0);
      
      setSuccess(
        `Successfully processed ${response.data.length} assets and created ${totalTransactions} transactions. ` +
        `Total interest: ₹${totalInterest.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
      );
      setPreview(null);
      setSelectedAsset('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to calculate interest for all assets');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>Interest Calculator</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Calculate and generate interest transactions for Fixed Deposits, Recurring Deposits, and Bonds.
        You can preview or generate interest for any date range, including future dates.
      </p>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="card">
        <h3>Calculate Interest for Asset</h3>
        
        <div className="form-group">
          <label>Select Asset</label>
          <select
            value={selectedAsset}
            onChange={(e) => {
              setSelectedAsset(e.target.value);
              setPreview(null);
              setError(null);
              setSuccess(null);
            }}
          >
            <option value="">Select an asset...</option>
            {assets.map((asset) => (
              <option key={asset.id} value={asset.id}>
                {asset.name} ({asset.type}) - {asset.institution}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '15px' }}>
          <div className="form-group">
            <label>From Date (optional)</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              placeholder="Leave empty to start from asset start date"
            />
            <small style={{ color: '#666', fontSize: '12px' }}>
              Leave empty to calculate from asset start date or last interest date
            </small>
          </div>
          
          <div className="form-group">
            <label>To Date (optional)</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              placeholder="Leave empty for today"
            />
            <small style={{ color: '#666', fontSize: '12px' }}>
              Leave empty for today, or select future date for projection
            </small>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
          <button
            className="btn btn-primary"
            onClick={handlePreview}
            disabled={loading || !selectedAsset}
          >
            Preview Interest
          </button>
          <button
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={loading || !selectedAsset}
            style={{ backgroundColor: '#27ae60' }}
          >
            Generate Transactions
          </button>
          <button
            className="btn btn-primary"
            onClick={handleCalculateAll}
            disabled={loading}
            style={{ backgroundColor: '#e67e22', marginLeft: 'auto' }}
          >
            Calculate All Assets
          </button>
        </div>
      </div>

      {preview && (
        <div className="card">
          <h3>Interest Calculation Results</h3>
          <div style={{ marginBottom: '15px' }}>
            <strong>Asset:</strong> {preview.asset_name}<br />
            {preview.asset_details && (
              <>
                <strong>Asset Period:</strong> {preview.asset_details.start_date || 'Not set'} to {preview.asset_details.end_date || 'Open'}<br />
                {preview.asset_details.asset_metadata && (
                  <>
                    <strong>Interest Rate:</strong> {preview.asset_details.asset_metadata.interest_rate}% per annum, 
                    paid {preview.asset_details.asset_metadata.interest_frequency}<br />
                  </>
                )}
              </>
            )}
            <strong>Total Interest:</strong> ₹{preview.total_interest.toLocaleString('en-IN', { maximumFractionDigits: 2 })}<br />
            {preview.transactions_created > 0 && (
              <strong style={{ color: '#27ae60' }}>
                ✓ {preview.transactions_created} transaction(s) created
              </strong>
            )}
          </div>

          {preview.pending_interests.length > 0 ? (
            <>
              <h4>Interest Breakdown ({preview.pending_interests.length} period(s))</h4>
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Days</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.pending_interests.map((interest, index) => (
                    <tr key={index}>
                      <td>{interest.date}</td>
                      <td style={{ color: 'green', fontWeight: 'bold' }}>
                        ₹{interest.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                      <td>{interest.metadata?.days || '-'}</td>
                      <td>{interest.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <div style={{ 
              background: '#fff3cd', 
              padding: '12px', 
              borderRadius: '4px',
              color: '#856404',
              border: '1px solid #ffeaa7'
            }}>
              {fromDate || toDate ? (
                <>
                  <strong>ℹ️ No interest to calculate for the selected date range.</strong>
                  <br />
                  <small>
                    {preview.asset_details && (
                      <>
                        Asset period: {preview.asset_details.start_date || 'Not set'} to {preview.asset_details.end_date || 'Not set'}.
                        <br />
                      </>
                    )}
                    The selected date range may be outside the asset's valid period, 
                    or all interest transactions for this period have already been recorded.
                  </small>
                </>
              ) : (
                <>
                  <strong>✓ No pending interest.</strong>
                  <br />
                  <small>All interest transactions are up to date!</small>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {assets.length === 0 && (
        <div className="card">
          <p style={{ color: '#666', textAlign: 'center' }}>
            No fixed income assets found. Create a Fixed Deposit, Recurring Deposit, or Bond first.
          </p>
        </div>
      )}
    </div>
  );
}

export default InterestCalculator;
