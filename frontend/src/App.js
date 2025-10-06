import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage';
import PropertyPage from './pages/PropertyPage';
import './App.css';

function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  });
  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('theme-dark');
    else document.documentElement.classList.remove('theme-dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <BrowserRouter>
      <div className="App">
        <nav style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 16, alignItems: 'center' }}>
          <Link to="/">Dashboard</Link>
          <div style={{ marginLeft: 'auto' }}>
            <button onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} className="input" style={{ cursor: 'pointer' }}>
              {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            </button>
          </div>
        </nav>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/property/:name" element={<PropertyPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
