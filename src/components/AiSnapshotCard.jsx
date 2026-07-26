import React, { useMemo } from 'react';

export default function AiSnapshotCard({ state, showToast }) {
  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const prevMonth = prevMonthDate.getMonth();
  const prevYear = prevMonthDate.getFullYear();

  const currentMonthLabel = now.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  // Current Month Transactions
  const currentTx = useMemo(() => {
    if (!state || !state.transactions) return [];
    return state.transactions.filter((t) => {
      const d = new Date(t.date + 'T00:00:00');
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
  }, [state, currentMonth, currentYear]);

  // Previous Month Transactions
  const prevTx = useMemo(() => {
    if (!state || !state.transactions) return [];
    return state.transactions.filter((t) => {
      const d = new Date(t.date + 'T00:00:00');
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    });
  }, [state, prevMonth, prevYear]);

  // Income, Expenses, Savings Calculation
  const income = useMemo(() => currentTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0), [currentTx]);
  const expense = useMemo(() => currentTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0), [currentTx]);
  const saved = useMemo(() => currentTx.filter((t) => t.type === 'goal').reduce((s, t) => s + t.amount, 0), [currentTx]);

  const prevExpense = useMemo(() => prevTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0), [prevTx]);

  const savingsRate = income > 0 ? Math.max(0, Math.round(((income - expense) / income) * 100)) : 0;
  const netUncommitted = income - expense - saved;

  // Category Breakdown
  const categoryTotals = useMemo(() => {
    const map = {};
    currentTx.filter((t) => t.type === 'expense').forEach((t) => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [currentTx]);

  const topSpendingCategory = categoryTotals[0] ? categoryTotals[0] : null;

  // Generate Smart Insights
  const insights = useMemo(() => {
    const list = [];

    // 1. Savings Grade
    if (savingsRate >= 30) {
      list.push({
        type: 'good',
        title: `Grade A Savings Rate (${savingsRate}%)`,
        text: `Exceptional financial discipline! You saved ${savingsRate}% of your income in ${currentMonthLabel}, well above the standard 20% benchmark.`
      });
    } else if (savingsRate >= 15) {
      list.push({
        type: 'good',
        title: `Healthy Savings Rate (${savingsRate}%)`,
        text: `You saved ${savingsRate}% of your earnings this month. Aim for 30% by keeping variable expenses tight.`
      });
    } else {
      list.push({
        type: 'warning',
        title: `Savings Rate Alert (${savingsRate}%)`,
        text: `Your savings rate is currently low. Consider reviewing variable discretionary spending.`
      });
    }

    // 2. Month-over-Month Expense Variance
    if (prevExpense > 0) {
      const diff = expense - prevExpense;
      const pct = Math.abs(Math.round((diff / prevExpense) * 100));
      if (diff < 0) {
        list.push({
          type: 'good',
          title: `Monthly Outflow Reduced by ${pct}%`,
          text: `You spent ${inr(Math.abs(diff))} less in ${currentMonthLabel} compared to last month. Great job controlling expenses!`
        });
      } else if (diff > 0) {
        list.push({
          type: 'warning',
          title: `Outflow Increased by ${pct}%`,
          text: `Expenses rose by ${inr(diff)} compared to last month. Check top spending categories.`
        });
      }
    }

    // 3. Top Spending Category Highlight
    if (topSpendingCategory) {
      const pctOfExpense = expense > 0 ? Math.round((topSpendingCategory[1] / expense) * 100) : 0;
      list.push({
        type: 'info',
        title: `Highest Expense: ${topSpendingCategory[0]}`,
        text: `${topSpendingCategory[0]} accounted for ${inr(topSpendingCategory[1])} (${pctOfExpense}% of total monthly spending).`
      });
    }

    // 4. Uncommitted Surplus Recommendation
    if (netUncommitted > 0) {
      list.push({
        type: 'good',
        title: `Surplus Allocation Tip`,
        text: `You have an uncommitted surplus of ${inr(netUncommitted)}. Moving 50% into your Emergency Fund will strengthen your safety buffer!`
      });
    }

    return list;
  }, [income, expense, savingsRate, prevExpense, topSpendingCategory, netUncommitted, currentMonthLabel]);

  const handleCopyReport = () => {
    const reportText = [
      `MONTHLY FINANCIAL SNAPSHOT: ${currentMonthLabel}`,
      `--------------------------------------------------`,
      `Logged Income: ${inr(income)}`,
      `Total Spent: ${inr(expense)}`,
      `Sent to Goals / Debt: ${inr(saved)}`,
      `Net Surplus: ${inr(netUncommitted)}`,
      `Savings Rate: ${savingsRate}%`,
      `Top Expense: ${topSpendingCategory ? `${topSpendingCategory[0]} (${inr(topSpendingCategory[1])})` : 'N/A'}`,
      ``,
      `SMART INSIGHTS:`,
      ...insights.map((i) => `• ${i.title}: ${i.text}`),
      `--------------------------------------------------`,
      `Generated by Personal Ledger App`
    ].join('\n');

    navigator.clipboard.writeText(reportText);
    showToast('Financial Summary copied to clipboard!');
  };

  return (
    <div class="card" style={{ border: '1.5px solid var(--brass)', background: 'var(--paper)', marginBottom: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <h2 style={{ margin: 0, color: 'var(--brass)' }}>
          AI Financial Snapshot & Insights
        </h2>
        <button
          onClick={handleCopyReport}
          class="btn-secondary"
          style={{ width: 'auto', padding: '5px 12px', fontSize: '11.5px', marginTop: 0, color: 'var(--ink)' }}
        >
          Copy Report
        </button>
      </div>

      <div class="goal-sub" style={{ marginBottom: '14px' }}>
        Automated intelligence summary for <strong>{currentMonthLabel}</strong> based on your logged transactions and budget goals.
      </div>

      {/* Grid of Smart Insight Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {insights.map((item, idx) => (
          <div
            key={idx}
            style={{
              background: 'var(--paper-2)',
              borderLeft: `4px solid ${
                item.type === 'good' ? 'var(--income)' : item.type === 'warning' ? 'var(--expense)' : 'var(--brass)'
              }`,
              borderRadius: '8px',
              padding: '10px 14px',
              borderTop: '1px solid var(--line)',
              borderRight: '1px solid var(--line)',
              borderBottom: '1px solid var(--line)'
            }}
          >
            <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--ink)', marginBottom: '3px' }}>
              {item.title}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--ink-soft)', lineHeight: '1.4' }}>
              {item.text}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
