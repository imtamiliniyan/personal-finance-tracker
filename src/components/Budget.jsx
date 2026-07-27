import React, { useMemo } from 'react';

export default function Budget({ state, onDeleteBudgetItem, onAddBudgetItem }) {
  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const now = new Date();

  // Current month expense transactions
  const monthExpenses = useMemo(() => {
    if (!state || !state.transactions) return [];
    return state.transactions.filter((t) => {
      const d = new Date(t.date + 'T00:00:00');
      return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  }, [state]);

  const budgetList = state?.budget || [];
  const totalPlanned = useMemo(() => budgetList.reduce((s, b) => s + b.planned, 0), [budgetList]);

  return (
    <section class="tab active">
      <div class="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h2 style={{ margin: 0 }}>Monthly Budget</h2>
          <button type="button" class="btn-primary" onClick={onAddBudgetItem} style={{ width: 'auto', padding: '8px 16px', fontSize: '13px' }}>
            + New Category
          </button>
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
                .reduce((s, t) => s + t.amount, 0);

              const cls = actual > b.planned ? 'over' : actual > 0 ? 'under' : '';

              return (
                <div key={b.name + idx} class="budget-row">
                  <div class="name">{b.name}</div>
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
              );
            })}

            <div class="budget-total">
              <span>Total planned</span>
              <span>{inr(totalPlanned)}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
