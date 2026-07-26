import React from 'react';

export default function Header({ activeTab, onOpenSettings, onAddClick }) {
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

  const currentTitle = titles[activeTab] || 'Overview';
  const showAddBtn = activeTab === 'goals' || activeTab === 'budget' || activeTab === 'loans' || activeTab === 'calendar' || activeTab === 'investments';

  return (
    <>
      {/* Mobile Top Header */}
      <header class="top">
        <div class="eyebrow">Personal Ledger</div>
        <h1>{currentTitle}</h1>
        {showAddBtn && (
          <button class="settings-btn" onClick={onAddClick} style={{ right: '78px', display: 'flex' }}>
            + Add
          </button>
        )}
        <button class="settings-btn" onClick={onOpenSettings}>
          Settings
        </button>
      </header>

      {/* Desktop Top Header */}
      <header class="desktop-header">
        <div class="title-block">
          <div class="eyebrow">Personal Ledger</div>
          <h1>{currentTitle}</h1>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button class="btn-primary" onClick={onAddClick} style={{ padding: '8px 16px', fontSize: '13px', width: 'auto' }}>
            + Log Transaction
          </button>
        </div>
      </header>
    </>
  );
}
