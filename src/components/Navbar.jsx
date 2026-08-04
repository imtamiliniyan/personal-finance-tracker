import React from 'react';

export default function Navbar({ activeTab, setActiveTab, onOpenSettings, onOpenLanding, state, isDarkMode, onToggleTheme }) {
  const userName = state?.userName || 'Account Holder';

  const tabs = [
    { key: 'overview', label: 'Overview', ico: '▤' },
    { key: 'add', label: 'Add', ico: '＋' },
    { key: 'goals', label: 'Goals', ico: '◎' },
    { key: 'loans', label: 'Loans', ico: '▰' },
    { key: 'investments', label: 'Investments', ico: '▲' },
    { key: 'calendar', label: 'Calendar', ico: '⊞' },
    { key: 'budget', label: 'Budget', ico: '▦' },
    { key: 'timeline', label: 'Trends', ico: '∿' }
  ];

  return (
    <>
      {/* Desktop Left Navigation Sidebar */}
      <aside class="desktop-sidebar">
        <div class="desktop-logo" onClick={onOpenLanding} style={{ cursor: 'pointer' }} title="View Landing Page">
          <div class="stamp-mini">₹</div>
          <span>Ledger</span>
        </div>
        <div class="desktop-nav-list">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              class={`desktop-nav-item ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <span class="ico">{tab.ico}</span> {tab.key === 'add' ? 'Add Transaction' : tab.label}
            </button>
          ))}
        </div>
        <div class="desktop-sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <button class="desktop-nav-item" onClick={onOpenSettings} style={{ flex: 1, marginBottom: 0 }}>
              Settings
            </button>
            <button 
              class="theme-toggle-sidebar-btn" 
              onClick={onToggleTheme} 
              title="Toggle Dark/Light Mode"
            >
              {isDarkMode ? (
                <img src="/sun.png" alt="Light Mode" style={{ width: '20px', height: '20px', display: 'block' }} />
              ) : (
                <img src="/moon.png" alt="Dark Mode" style={{ width: '20px', height: '20px', display: 'block' }} />
              )}
            </button>
          </div>
          <div style={{ fontSize: '11px', color: '#7E8B82', textAlign: 'center', marginTop: '6px', fontFamily: 'var(--font-mono)' }}>
            Account: <span class="shortcut-badge" style={{ color: 'var(--paper)', borderColor: 'var(--brass)' }}>{userName}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav class="bottom">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            class={activeTab === tab.key ? 'active' : ''}
            onClick={() => setActiveTab(tab.key)}
          >
            <span class="ico">{tab.ico}</span>
            {tab.label}
          </button>
        ))}
      </nav>
    </>
  );
}
