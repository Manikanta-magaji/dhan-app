import React, { useState, useEffect } from 'react';
import { assetsApi, personsApi } from '../services/api';

function Assets() {
  const [assets, setAssets] = useState([]);
  const [persons, setPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [formData, setFormData] = useState({
    person_id: '',
    name: '',
    type: 'bank',
    institution: '',
    currency: 'INR',
    start_date: '',
    end_date: '',
    asset_metadata: {},
  });
  // Interest-related fields for FD/RD/Bond
  const [interestFields, setInterestFields] = useState({
    principal: '',
    interest_rate: '',
    interest_frequency: 'monthly',
  });
  const assetTypes = [
    'bank',
    'fixed_deposit',
    'recurring_deposit',
    'bond',
    'cash_debt',
    'equity_account',
    'mutual_fund_account',
    'gold',
    'other',
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [assetsRes, personsRes] = await Promise.all([
        assetsApi.getAll(),
        personsApi.getAll(),
      ]);
      setAssets(assetsRes.data);
      setPersons(personsRes.data);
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
      // Build metadata for fixed income assets
      let metadata = { ...formData.asset_metadata };
      
      if (['fixed_deposit', 'recurring_deposit', 'bond'].includes(formData.type)) {
        const amount = parseFloat(interestFields.principal) || 0;
        metadata = {
          ...metadata,
          principal: amount,  // For backward compatibility
          interest_rate: parseFloat(interestFields.interest_rate) || 0,
          interest_frequency: interestFields.interest_frequency,
        };
        
        // For RD, also store as monthly_installment for clarity
        if (formData.type === 'recurring_deposit') {
          metadata.monthly_installment = amount;
        }
      }
      
      const data = {
        ...formData,
        person_id: parseInt(formData.person_id),
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
        asset_metadata: metadata,
      };
      
      if (editingAsset) {
        await assetsApi.update(editingAsset.id, data);
      } else {
        await assetsApi.create(data);
      }
      
      setFormData({
        person_id: '',
        name: '',
        type: 'bank',
        institution: '',
        currency: 'INR',
        start_date: '',
        end_date: '',
        asset_metadata: {},
      });
      setInterestFields({
        principal: '',
        interest_rate: '',
        interest_frequency: 'monthly',
      });
      setShowForm(false);
      setEditingAsset(null);
      loadData();
    } catch (err) {
      setError(editingAsset ? 'Failed to update asset' : 'Failed to create asset');
      console.error(err);
    }
  };

  const handleEdit = (asset) => {
    setEditingAsset(asset);
    setFormData({
      person_id: asset.person_id.toString(),
      name: asset.name,
      type: asset.type,
      institution: asset.institution || '',
      currency: asset.currency,
      start_date: asset.start_date || '',
      end_date: asset.end_date || '',
      asset_metadata: asset.asset_metadata || {},
    });
    
    // Prepopulate interest fields if they exist in metadata
    if (asset.asset_metadata) {
      setInterestFields({
        principal: asset.asset_metadata.principal?.toString() || '',
        interest_rate: asset.asset_metadata.interest_rate?.toString() || '',
        interest_frequency: asset.asset_metadata.interest_frequency || 'monthly',
      });
    }
    
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    setEditingAsset(null);
    setShowForm(false);
    setFormData({
      person_id: '',
      name: '',
      type: 'bank',
      institution: '',
      currency: 'INR',
      start_date: '',
      end_date: '',
      asset_metadata: {},
    });
    setInterestFields({
      principal: '',
      interest_rate: '',
      interest_frequency: 'monthly',
    });
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this asset? This will also delete all related transactions.')) {
      try {
        await assetsApi.delete(id);
        loadData();
      } catch (err) {
        setError('Failed to delete asset');
        console.error(err);
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading assets...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>Assets</h2>
        <button className="btn btn-primary" onClick={() => {
          if (showForm) {
            handleCancelEdit();
          } else {
            setShowForm(true);
          }
        }}>
          {showForm ? 'Cancel' : 'Add Asset'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {showForm && (
        <div className="card">
          <h3>{editingAsset ? 'Edit Asset' : 'Add New Asset'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Person *</label>
              <select
                value={formData.person_id}
                onChange={(e) => setFormData({ ...formData, person_id: e.target.value })}
                required
              >
                <option value="">Select Person</option>
                {persons.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Asset Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                {assetTypes.map((type) => (
                  <option key={type} value={type}>
                    {type.replace('_', ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Institution</label>
              <input
                type="text"
                value={formData.institution}
                onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Currency</label>
              <input
                type="text"
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Start Date</label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>End Date {['fixed_deposit', 'recurring_deposit', 'bond'].includes(formData.type) && '(Maturity Date) *'}</label>
              <input
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                required={['fixed_deposit', 'recurring_deposit', 'bond'].includes(formData.type)}
              />
            </div>
            
            {/* Interest fields for Fixed Income Assets */}
            {['fixed_deposit', 'recurring_deposit', 'bond'].includes(formData.type) && (
              <>
                <hr style={{ margin: '20px 0', borderColor: '#ddd' }} />
                <h4 style={{ marginBottom: '15px', color: '#2c3e50' }}>Interest Details</h4>
                
                <div className="form-group">
                  <label>
                    {formData.type === 'recurring_deposit' 
                      ? 'Monthly Installment Amount *' 
                      : 'Principal Amount *'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={interestFields.principal}
                    onChange={(e) => setInterestFields({ ...interestFields, principal: e.target.value })}
                    required
                    placeholder={formData.type === 'recurring_deposit' 
                      ? 'e.g., 5000 (monthly deposit)' 
                      : 'e.g., 500000 (one-time amount)'}
                  />
                  {formData.type === 'recurring_deposit' && (
                    <small style={{ color: '#666', fontSize: '12px', display: 'block', marginTop: '4px' }}>
                      Enter the amount you deposit every month
                    </small>
                  )}
                </div>
                
                <div className="form-group">
                  <label>Interest Rate (% per annum) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={interestFields.interest_rate}
                    onChange={(e) => setInterestFields({ ...interestFields, interest_rate: e.target.value })}
                    required
                    placeholder="e.g., 7.5"
                  />
                </div>
                
                <div className="form-group">
                  <label>Interest Payout Frequency *</label>
                  <select
                    value={interestFields.interest_frequency}
                    onChange={(e) => setInterestFields({ ...interestFields, interest_frequency: e.target.value })}
                    required
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="semi_annually">Semi-Annually</option>
                    <option value="annually">Annually</option>
                    <option value="at_maturity">At Maturity</option>
                  </select>
                </div>
                
                <div style={{ 
                  background: '#e8f4f8', 
                  padding: '12px', 
                  borderRadius: '4px', 
                  fontSize: '14px',
                  color: '#2c3e50'
                }}>
                  <strong>Note:</strong> Interest will be calculated automatically based on these parameters.<br />
                  {formData.type === 'recurring_deposit' && (
                    <small>
                      For Recurring Deposits, each monthly installment earns interest from its deposit date. 
                      Interest is calculated cumulatively on all installments made so far.
                    </small>
                  )}
                  {formData.type !== 'recurring_deposit' && (
                    <small>
                      Interest is calculated on the principal amount for the specified frequency.
                    </small>
                  )}
                </div>
              </>
            )}
            
            <button type="submit" className="btn btn-primary">
              {editingAsset ? 'Update Asset' : 'Create Asset'}
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Owner</th>
              <th>Institution</th>
              <th>Currency</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset) => {
              const person = persons.find((p) => p.id === asset.person_id);
              return (
                <tr key={asset.id}>
                  <td>{asset.name}</td>
                  <td>{asset.type}</td>
                  <td>{person?.name || '-'}</td>
                  <td>{asset.institution || '-'}</td>
                  <td>{asset.currency}</td>
                  <td>
                    <button
                      className="btn btn-primary"
                      onClick={() => handleEdit(asset)}
                      style={{ padding: '5px 10px', fontSize: '12px', marginRight: '5px' }}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleDelete(asset.id)}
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

export default Assets;
