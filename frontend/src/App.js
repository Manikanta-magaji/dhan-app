import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Persons from './components/Persons';
import Assets from './components/Assets';
import Transactions from './components/Transactions';
import InterestCalculator from './components/InterestCalculator';
import './index.css';

function App() {
  return (
    <Router>
      <div className="header">
        <div className="container">
          <h1>🔥 Firefly Personal Wealth Tracker</h1>
          <nav className="nav">
            <Link to="/">Dashboard</Link>
            <Link to="/persons">Persons</Link>
            <Link to="/assets">Assets</Link>
            <Link to="/transactions">Transactions</Link>
            <Link to="/interest">Interest Calculator</Link>
          </nav>
        </div>
      </div>

      <div className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/persons" element={<Persons />} />
          <Route path="/assets" element={<Assets />} />
          <Route path="/interest" element={<InterestCalculator />} />
          <Route path="/transactions" element={<Transactions />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
