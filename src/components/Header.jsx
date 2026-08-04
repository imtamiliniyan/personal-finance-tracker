import React from 'react';

export default function Header({ activeTab, onOpenSettings, onAddClick, isDarkMode, onToggleTheme }) {
  const titles = {
    overview: 'Overview',
    add: 'Add transaction',
    goals: 'Goals',
    loans: 'Loans & Gold Pledges',
    investments: 'Investments & Wealth Portfolio',
    calendar: 'Subscription Calendar',
    budget: 'Budget',
    timeline: 'Trends'
  };

  // Tabs where the header "+" adds an item to that tab rather than logging a
  // transaction. Labels are per-tab so the desktop button says what it does.
  const addLabels = {
    goals: '+ New Goal',
    budget: '+ New Category',
    loans: '+ Add Loan / Pledge',
    calendar: '+ Add Subscription',
    investments: '+ Add Investment'
  };

  const currentTitle = titles[activeTab] || 'Overview';
  const contextualAddLabel = addLabels[activeTab];

  return (
    <>
      {/* Mobile Top Header */}
      <header class="top">
        <div class="eyebrow">Personal Ledger</div>
        <h1>{currentTitle}</h1>
        <div class="header-actions">
          {contextualAddLabel && (
            <button class="settings-btn" onClick={onAddClick}>
              + Add
            </button>
          )}
          <button 
            class="theme-toggle-icon-btn" 
            onClick={onToggleTheme} 
            title="Toggle Dark/Light Mode"
          >
            {isDarkMode ? (
              <img src="/sun.png" alt="Light Mode" style={{ width: '20px', height: '20px', display: 'block' }} />
            ) : (
              <img src="/moon.png" alt="Dark Mode" style={{ width: '20px', height: '20px', display: 'block' }} />
            )}
          </button>
          <button class="settings-btn" onClick={onOpenSettings}>
            Settings
          </button>
        </div>
      </header>

      {/* Desktop Top Header */}
      <header class="desktop-header">
        <div class="title-block">
          <div class="eyebrow">Personal Ledger</div>
          <h1>{currentTitle}</h1>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button class="btn-primary" onClick={onAddClick} style={{ padding: '8px 16px', fontSize: '13px', width: 'auto' }}>
            {contextualAddLabel || '+ Log Transaction'}
          </button>
        </div>
      </header>
    </>
  );
}
