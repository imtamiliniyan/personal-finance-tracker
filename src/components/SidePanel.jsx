import React from 'react';

export default function SidePanel({ state }) {
  if (!state) return null;

  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const monthlyTxs = (state.transactions || []).filter(
    (t) => (t.date || '').slice(0, 7) === currentMonthStr
  );

  let income = 0;
  let expense = 0;
  let saved = 0;

  monthlyTxs.forEach((t) => {
    if (t.type === 'income') income += t.amount || 0;
    else if (t.type === 'expense') expense += t.amount || 0;
    else if (t.type === 'goal') saved += t.amount || 0;
  });

  const fixedTotal = (state.budget || []).reduce((acc, item) => acc + (item.planned || 0), 0);
  const free = Math.max(0, income - expense - saved);
  const savingsRate = income > 0 ? Math.round(((saved + free) / income) * 100) : 0;

  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const getAdvice = () => {
    if (income === 0) return 'Log your retainer or freelance income to calculate health metrics.';
    if (savingsRate >= 30) return 'Excellent savings rate! You are saving over 30% of your income.';
    if (savingsRate >= 15) return 'Healthy savings rate. Keep adding to your goal funds.';
    return 'High expense ratio this month. Review your budget obligations.';
  };

  return (
    <div class="desktop-side-panel">
      {/* Quick Summary Card */}
      <div class="card">
        <h3 style={{ margin: '0 0 12px 0' }}>Financial Pulse</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'var(--muted)' }}>Income Logged</span>
            <strong style={{ color: 'var(--income)' }}>{inr(income)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'var(--muted)' }}>Outflows</span>
            <strong style={{ color: 'var(--expense)' }}>{inr(expense)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'var(--muted)' }}>Saved / Debt</span>
            <strong style={{ color: 'var(--goal)' }}>{inr(saved)}</strong>
          </div>
          <hr style={{ borderColor: 'var(--line)', margin: '4px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px' }}>
            <span style={{ fontWeight: 600 }}>Uncommitted Cash</span>
            <strong style={{ color: 'var(--paper)', fontSize: '15px' }}>{inr(free)}</strong>
          </div>
        </div>
      </div>

      {/* Advisory Card */}
      <div class="card" style={{ background: 'var(--paper-2)' }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', color: 'var(--brass)' }}>Monthly Insight</h4>
        <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.5, color: 'var(--ink-soft)' }}>
          {getAdvice()}
        </p>
      </div>
    </div>
  );
}
