import React, { useState, useCallback } from 'react';
import AiSnapshotCard from './AiSnapshotCard';
import ReceiptModal from './ReceiptModal';

export default function Overview({
  state,
  onDeleteTx,
  onEditTxDate,
  searchInputRef,
  showToast,
  selectedMonth,
  onPrevMonth,
  onNextMonth
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewingAttachment, setViewingAttachment] = useState(null);
  // id of the transaction currently being date-edited inline
  const [editingDateId, setEditingDateId] = useState(null);

  if (!state) return null;

  // Derive a human-readable label from the YYYY-MM string
  const monthLabel = selectedMonth
    ? new Date(selectedMonth + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : '';

  // Only show transactions for the selected month in summary cards
  const monthlyTxs = (state.transactions || []).filter(
    (t) => (t.date || '').slice(0, 7) === selectedMonth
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
  const savingsRate = income > 0 ? Math.round(((saved + (income - expense - saved)) / income) * 100) : 0;

  // Transaction list: scoped to selected month by default, then search/filter on top
  const filteredTransactions = (state.transactions || [])
    .filter((t) => {
      // Month scope (unless search is active — let user search all history)
      if (!searchQuery.trim() && (t.date || '').slice(0, 7) !== selectedMonth) return false;
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (t.category || '').toLowerCase().includes(q) ||
        (t.note || '').toLowerCase().includes(q) ||
        (t.currency || '').toLowerCase().includes(q) ||
        String(t.amount || '').includes(q)
      );
    })
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));

  const recentList = filteredTransactions;

  const userName = state?.userName || 'Account Holder';
  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const currSymbol = { USD: '$', EUR: '€', GBP: '£', AED: 'AED ', SGD: 'S$' };

  const handlePrintStatement = () => window.print();

  const handleSaveMarkdown = () => {
    const mdLines = [
      `# Personal Ledger: Statement of Account`,
      `**Account Holder:** ${userName}`,
      `**Period:** ${monthLabel}`,
      `**Generated on:** ${new Date().toLocaleDateString('en-IN')}`,
      ``,
      `## Financial Summary`,
      `| Metric | Amount |`,
      `| :--- | :--- |`,
      `| **Total Logged Income** | ${inr(income)} |`,
      `| **Total Expenses** | ${inr(expense)} |`,
      `| **Sent to Goals / Debt** | ${inr(saved)} |`,
      `| **Uncommitted Free Balance** | ${inr(free)} |`,
      `| **Savings Rate** | ${savingsRate}% |`,
      `| **Fixed Monthly Budget** | ${inr(fixedTotal)} |`,
      ``,
      `## Itemized Ledger Transactions`,
      `| Date | Type | Category | Note | Amount (INR) |`,
      `| :--- | :--- | :--- | :--- | :--- |`
    ];

    filteredTransactions.forEach((t) => {
      const sign = t.type === 'income' ? '+' : '−';
      const foreignInfo =
        t.currency && t.currency !== 'INR'
          ? ` (${currSymbol[t.currency]}${t.originalAmount} @ ₹${t.exchangeRate})`
          : '';
      mdLines.push(
        `| ${t.date} | ${t.type} | ${t.category}${foreignInfo} | ${t.note || '-'} | **${sign}${inr(t.amount)}** |`
      );
    });

    mdLines.push(``, `---`, `*Generated for ${userName} by Personal Ledger App*`);

    const blob = new Blob([mdLines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statement-${userName.toLowerCase().replace(/\s+/g, '-')}-${selectedMonth}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDateEdit = useCallback(
    (id, newDate) => {
      if (!newDate) return;
      onEditTxDate(id, newDate);
      setEditingDateId(null);
      showToast('Date updated');
    },
    [onEditTxDate, showToast]
  );

  return (
    <section>
      {/* Printable Statement Container */}
      <div class="print-statement-header" style={{ display: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #16241F', paddingBottom: '12px', marginBottom: '16px' }}>
          <div>
            <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '22px', margin: 0, color: '#16241F' }}>PERSONAL LEDGER: STATEMENT OF ACCOUNT</h1>
            <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#16241F', marginTop: '6px' }}>Account Holder: {userName}</div>
            <div style={{ fontSize: '12px', color: '#555', marginTop: '2px' }}>Period: {monthLabel} &nbsp;·&nbsp; Generated on: {new Date().toLocaleDateString('en-IN')}</div>
          </div>
          <div style={{ border: '2px dashed #A9812B', borderRadius: '50%', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#A9812B', fontSize: '11px', textAlign: 'center', transform: 'rotate(-8deg)' }}>
            VERIFIED<br />STAT
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px', fontSize: '12px' }}>
          <thead>
            <tr style={{ background: '#EFE6C9', color: '#16241F' }}>
              <th style={{ padding: '8px', border: '1px solid #C9B98A', textAlign: 'left' }}>Total Income</th>
              <th style={{ padding: '8px', border: '1px solid #C9B98A', textAlign: 'left' }}>Total Expenses</th>
              <th style={{ padding: '8px', border: '1px solid #C9B98A', textAlign: 'left' }}>Sent to Goals / Debt</th>
              <th style={{ padding: '8px', border: '1px solid #C9B98A', textAlign: 'left' }}>Free Cashflow</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ padding: '8px', border: '1px solid #C9B98A', fontWeight: 'bold' }}>{inr(income)}</td>
              <td style={{ padding: '8px', border: '1px solid #C9B98A', fontWeight: 'bold' }}>{inr(expense)}</td>
              <td style={{ padding: '8px', border: '1px solid #C9B98A', fontWeight: 'bold' }}>{inr(saved)}</td>
              <td style={{ padding: '8px', border: '1px solid #C9B98A', fontWeight: 'bold' }}>{inr(free)}</td>
            </tr>
          </tbody>
        </table>

        <h3 style={{ fontSize: '14px', margin: '0 0 8px', color: '#16241F' }}>Itemized Transactions</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
          <thead>
            <tr style={{ background: '#EFE6C9', color: '#16241F' }}>
              <th style={{ padding: '6px', border: '1px solid #C9B98A', textAlign: 'left' }}>Date</th>
              <th style={{ padding: '6px', border: '1px solid #C9B98A', textAlign: 'left' }}>Type</th>
              <th style={{ padding: '6px', border: '1px solid #C9B98A', textAlign: 'left' }}>Category</th>
              <th style={{ padding: '6px', border: '1px solid #C9B98A', textAlign: 'left' }}>Notes</th>
              <th style={{ padding: '6px', border: '1px solid #C9B98A', textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.map((t) => (
              <tr key={t.id}>
                <td style={{ padding: '6px', border: '1px solid #C9B98A' }}>{t.date}</td>
                <td style={{ padding: '6px', border: '1px solid #C9B98A', textTransform: 'capitalize' }}>{t.type}</td>
                <td style={{ padding: '6px', border: '1px solid #C9B98A' }}>{t.category}</td>
                <td style={{ padding: '6px', border: '1px solid #C9B98A' }}>{t.note || '-'}</td>
                <td style={{ padding: '6px', border: '1px solid #C9B98A', textAlign: 'right', fontWeight: 'bold' }}>
                  {t.type === 'income' ? '+' : '−'}{inr(t.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ marginTop: '30px', borderTop: '1px solid #16241F', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#666' }}>
          <div>Verified Passbook Statement · Confidential Record</div>
          <div>Page 1 of 1</div>
        </div>
      </div>

      {/* Screen Hero Display Card */}
      <div class="hero-card">
        {/* Centered Month Navigation */}
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '14px' }}>
          <div class="month-nav">
            <button
              class="month-nav-arrow"
              onClick={onPrevMonth}
              title="Previous month"
              aria-label="Previous month"
            >‹</button>
            <span class="month-nav-label">{monthLabel} Overview</span>
            <button
              class="month-nav-arrow"
              onClick={onNextMonth}
              title="Next month"
              aria-label="Next month"
            >›</button>
          </div>
        </div>

        <div class="hero-header" style={{ marginTop: '4px' }}>
          <div>
            <h1 class="hero-title">{inr(free)}</h1>
          </div>
          <div class="overview-account-holder" style={{ textAlign: 'right' }}>
            <div class="hero-sub" style={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '10px' }}>Account Holder</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 600, color: 'var(--ink)' }}>{userName}</div>
          </div>
        </div>

        <div class="hero-grid">
          <div class="hero-stat">
            <div class="label">Total income</div>
            <div class="val income">{inr(income)}</div>
          </div>
          <div class="hero-stat">
            <div class="label">Expenses</div>
            <div class="val expense">{inr(expense)}</div>
          </div>
          <div class="hero-stat">
            <div class="label">Sent to goals / debt</div>
            <div class="val goal">{inr(saved)}</div>
          </div>
        </div>

        <div class="hero-fixed" style={{ flexWrap: 'wrap', gap: '8px' }}>
          <span>
            Savings rate: <strong style={{ color: 'var(--income)' }}>{savingsRate}%</strong> &nbsp;·&nbsp; Fixed total: <span class="val">{inr(fixedTotal)}</span>
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={handlePrintStatement}
              class="btn-secondary"
              style={{ width: 'auto', padding: '4px 10px', marginTop: 0, fontSize: '11.5px', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              title="Print or Save Monthly Statement as PDF"
            >
              🖨️ Print PDF
            </button>
            <button
              onClick={handleSaveMarkdown}
              class="btn-secondary"
              style={{ width: 'auto', padding: '4px 10px', marginTop: 0, fontSize: '11.5px', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              title="Download Statement as Markdown (.md)"
            >
              📝 Save Markdown (.md)
            </button>
          </div>
        </div>
      </div>

      {/* Monthly AI Financial Snapshot Card */}
      <AiSnapshotCard state={state} showToast={showToast} />

      {/* Transactions List Card */}
      <div class="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0 }}>
            {searchQuery.trim()
              ? 'Search results (all history)'
              : `${monthLabel} transactions`}
          </h2>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={handlePrintStatement}
              class="btn-secondary"
              style={{ width: 'auto', padding: '4px 10px', marginTop: 0, fontSize: '11.5px', color: 'var(--ink)' }}
            >
              🖨️ Print PDF
            </button>
            <button
              onClick={handleSaveMarkdown}
              class="btn-secondary"
              style={{ width: 'auto', padding: '4px 10px', marginTop: 0, fontSize: '11.5px', color: 'var(--ink)' }}
            >
              📝 Save (.md)
            </button>
          </div>
        </div>

        {/* Live Search Bar & Filter Chips */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
          <input
            type="text"
            ref={searchInputRef}
            placeholder="Search notes, categories, amounts… (searches all history)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              minWidth: '180px',
              padding: '9px 12px',
              borderRadius: '9px',
              border: '1px solid var(--line)',
              background: 'var(--paper-2)',
              fontSize: '13px',
              outline: 'none',
              fontFamily: 'var(--font-body)'
            }}
          />
          <div class="toggle-row" style={{ marginBottom: 0 }}>
            {['all', 'income', 'expense', 'goal'].map((fKey) => (
              <button
                key={fKey}
                type="button"
                class={typeFilter === fKey ? 'active' : ''}
                onClick={() => setTypeFilter(fKey)}
              >
                {fKey === 'all' ? 'All' : fKey === 'income' ? 'In' : fKey === 'expense' ? 'Out' : 'Saved'}
              </button>
            ))}
          </div>
        </div>

        {/* List Entries */}
        {recentList.length === 0 ? (
          <div class="empty-note">
            {searchQuery || typeFilter !== 'all'
              ? 'No matching entries found.'
              : `No entries for ${monthLabel}. Use ‹ to go back to a month with data.`}
          </div>
        ) : (
          recentList.map((t) => {
            const d = new Date(t.date + 'T00:00:00');
            const dateStr = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
            const sign = t.type === 'income' ? '+' : '−';
            const hasAttachment = !!t.attachment;
            const isForeign = t.currency && t.currency !== 'INR' && t.originalAmount;
            const isEditingDate = editingDateId === t.id;

            return (
              <div key={t.id} class="ledger-row">
                {/* Date cell — click to edit inline */}
                <div class="date" style={{ cursor: 'pointer', position: 'relative' }}>
                  {isEditingDate ? (
                    <input
                      type="date"
                      defaultValue={t.date}
                      autoFocus
                      onBlur={(e) => handleDateEdit(t.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleDateEdit(t.id, e.target.value);
                        if (e.key === 'Escape') setEditingDateId(null);
                      }}
                      style={{
                        width: '110px',
                        fontSize: '11px',
                        padding: '2px 4px',
                        borderRadius: '5px',
                        border: '1px solid var(--brass)',
                        background: 'var(--paper-2)',
                        color: 'var(--ink)',
                        fontFamily: 'var(--font-mono)',
                        outline: 'none'
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span
                      title="Tap to edit date"
                      onClick={() => setEditingDateId(t.id)}
                      style={{ display: 'block' }}
                    >
                      {dateStr}
                    </span>
                  )}
                </div>

                <div class="meta">
                  <div class="cat" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span>{t.type === 'goal' ? '→ ' + t.category : t.category}</span>

                    {/* Recurring badge */}
                    {t.recurring_id && (
                      <span
                        style={{
                          background: 'rgba(169,129,43,0.12)',
                          color: 'var(--brass)',
                          border: '1px solid var(--brass)',
                          borderRadius: '4px',
                          padding: '1px 5px',
                          fontSize: '10px',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 600
                        }}
                        title="Part of a recurring series"
                      >
                        ↺ recurring
                      </span>
                    )}

                    {/* Foreign Currency Badge */}
                    {isForeign && (
                      <span
                        style={{
                          background: 'rgba(47,111,78,0.12)',
                          color: 'var(--income)',
                          border: '1px solid var(--income)',
                          borderRadius: '4px',
                          padding: '1px 5px',
                          fontSize: '10px',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 600
                        }}
                        title={`Original: ${currSymbol[t.currency] || t.currency}${t.originalAmount} @ ₹${t.exchangeRate}/unit`}
                      >
                        {currSymbol[t.currency] || t.currency}{t.originalAmount} (@ ₹{t.exchangeRate})
                      </span>
                    )}

                    {/* Receipt Badge */}
                    {hasAttachment && (
                      <button
                        onClick={() => setViewingAttachment({ attachment: t.attachment, title: `${t.category} (${inr(t.amount)})` })}
                        style={{
                          background: 'rgba(169,129,43,0.15)',
                          color: 'var(--brass)',
                          border: '1px solid var(--brass)',
                          borderRadius: '4px',
                          padding: '1px 5px',
                          fontSize: '10px',
                          fontFamily: 'var(--font-mono)',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px'
                        }}
                        title="View Receipt Attachment"
                      >
                        Receipt
                      </button>
                    )}
                  </div>
                  {t.note && <div class="note">{t.note}</div>}
                </div>
                <div class={`amt ${t.type}`}>{sign}{inr(t.amount)}</div>
                <button class="del" onClick={() => onDeleteTx(t.id)} title="Delete transaction">
                  ✕
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Receipt Viewer Modal */}
      {viewingAttachment && (
        <ReceiptModal
          isOpen={!!viewingAttachment}
          attachment={viewingAttachment.attachment}
          title={viewingAttachment.title}
          onClose={() => setViewingAttachment(null)}
        />
      )}
    </section>
  );
}
