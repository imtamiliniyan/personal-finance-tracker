import React, { useMemo } from 'react';

export default function Budget({ state, onDeleteBudgetItem, onAddBudgetItem, selectedMonth, onPrevMonth, onNextMonth }) {
  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  // Derive label from shared selectedMonth prop ('YYYY-MM')
  const monthLabel = selectedMonth
    ? new Date(selectedMonth + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : '';

  // BUG FIX: was using new Date() which hardcodes "current calendar month" (Aug).
  // Now uses selectedMonth prop so July data actually shows up.
  const monthExpenses = useMemo(() => {
    if (!state || !state.transactions || !selectedMonth) return [];
    return state.transactions.filter((t) => {
      return t.type === 'expense' && (t.date || '').slice(0, 7) === selectedMonth;
    });
  }, [state, selectedMonth]);

  const budgetList = state?.budget || [];

  const totalPlanned = useMemo(() => budgetList.reduce((s, b) => s + (b.planned || 0), 0), [budgetList]);

  const totalActual = useMemo(() => {
    return budgetList.reduce((sum, b) => {
      const actual = monthExpenses
        .filter((t) => t.category === b.name)
        .reduce((s, t) => s + (t.amount || 0), 0);
      return sum + actual;
    }, 0);
  }, [budgetList, monthExpenses]);

  return (
    <section>
      <div class="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0 }}>Monthly Budget</h2>
          <button type="button" class="btn-primary" onClick={onAddBudgetItem} style={{ width: 'auto', padding: '8px 16px', fontSize: '13px' }}>
            + New Category
          </button>
        </div>

        {/* Month navigation — same shared state as Overview */}
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '14px' }}>
          <div class="month-nav">
            <button class="month-nav-arrow" onClick={onPrevMonth} title="Previous month" aria-label="Previous month">‹</button>
            <span class="month-nav-label">{monthLabel}</span>
            <button class="month-nav-arrow" onClick={onNextMonth} title="Next month" aria-label="Next month">›</button>
          </div>
        </div>

        {budgetList.length === 0 ? (
          <div class="empty-note">
            No budget categories yet. Tap + New Category to plan your first monthly spend.
          </div>
        ) : (
          <>
            <div class="budget-head">
              <span>Category</span>
              <span style={{ textAlign: 'right' }}>Planned</span>
              <span style={{ textAlign: 'right' }}>Actual</span>
              <span></span>
            </div>

            {budgetList.map((b, idx) => {
              const actual = monthExpenses
                .filter((t) => t.category === b.name)
                .reduce((s, t) => s + (t.amount || 0), 0);

              const isOver = actual > b.planned;
              const pct = b.planned > 0 ? Math.min(100, (actual / b.planned) * 100) : 0;
              const remaining = b.planned - actual;
              const cls = isOver ? 'over' : actual > 0 ? 'under' : '';

              return (
                <div key={b.name + idx} class="budget-row-wrap">
                  <div class="budget-row">
                    <div class="name">
                      {isOver && <span title="Over budget" style={{ marginRight: '4px' }}>⚠️</span>}
                      {b.name}
                    </div>
                    <div class="planned">{inr(b.planned)}</div>
                    <div class={`actual ${cls}`}>{inr(actual)}</div>
                    <button
                      class="budget-del"
                      onClick={() => onDeleteBudgetItem(idx, b.name)}
                      title="Remove category"
                    >
                      −
                    </button>
                  </div>

                  {/* Progress bar */}
                  <div class="budget-progress-track">
                    <div
                      class="budget-progress-fill"
                      style={{
                        width: `${pct.toFixed(1)}%`,
                        background: isOver ? 'var(--expense)' : 'var(--income)'
                      }}
                    />
                  </div>

                  {/* Remaining indicator */}
                  <div class="budget-remaining" style={{ color: isOver ? 'var(--expense)' : 'var(--muted)' }}>
                    {isOver
                      ? `Over by ${inr(Math.abs(remaining))}`
                      : actual > 0
                        ? `${inr(remaining)} remaining`
                        : 'No spend yet'}
                  </div>
                </div>
              );
            })}

            {/* Footer: total planned AND total actual */}
            <div class="budget-total">
              <span>Total planned</span>
              <span>{inr(totalPlanned)}</span>
            </div>
            <div class="budget-total" style={{ marginTop: '4px', paddingTop: '4px', borderTop: 'none' }}>
              <span style={{ color: totalActual > totalPlanned ? 'var(--expense)' : 'var(--ink-soft)' }}>
                Total actual{totalActual > totalPlanned ? ' ⚠️' : ''}
              </span>
              <span style={{ color: totalActual > totalPlanned ? 'var(--expense)' : 'var(--income)' }}>
                {inr(totalActual)}
              </span>
            </div>
            <div class="budget-total" style={{ marginTop: '2px', paddingTop: '4px', borderTop: '1px dashed var(--line)', fontSize: '12px', color: 'var(--muted)' }}>
              <span>Remaining budget</span>
              <span style={{ color: totalPlanned - totalActual < 0 ? 'var(--expense)' : 'var(--income)' }}>
                {inr(totalPlanned - totalActual)}
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
