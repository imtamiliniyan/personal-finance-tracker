import React, { useState } from 'react';

export default function Goals({ state, onUpdateGoal, onAddContribution, onAddGoal, onDeleteGoal, showToast }) {
  const [editingValues, setEditingValues] = useState({});

  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const keys = Object.keys(state?.goals || {});

  const handleCurrentChange = (key, val) => {
    setEditingValues({ ...editingValues, [key]: val });
  };

  const handleSaveBalance = (key) => {
    const val = parseFloat(editingValues[key] !== undefined ? editingValues[key] : state.goals[key].current);
    if (!isNaN(val) && val >= 0) {
      onUpdateGoal(key, val);
      showToast('Goal balance updated');
    }
  };

  return (
    <section class="tab active">
      {/* Header Actions */}
      <div class="card" style={{ padding: '14px 18px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>Savings Goals</h2>
          <button type="button" class="btn-primary" onClick={onAddGoal} style={{ width: 'auto', padding: '8px 16px', fontSize: '13px' }}>
            + New Goal
          </button>
        </div>
      </div>

      {keys.length === 0 ? (
        <div class="card">
          <div class="empty-note">No goals yet. Tap + New Goal to set your first savings target.</div>
        </div>
      ) : (
        keys.map((key) => {
          const g = state.goals[key];
          let targetForPct, subText, figureRight;

          if (g.target3 !== undefined) {
            targetForPct = g.target3;
            subText = `Target: 3-month essentials ${inr(g.target3)} · 6-month ${inr(g.target6)}`;
            figureRight = `${inr(Math.max(0, g.target3 - g.current))} to 3-mo target`;
          } else if (g.targetLow !== undefined) {
            targetForPct = g.targetLow;
            subText = `Target range: ${inr(g.targetLow)} to ${inr(g.targetHigh)}`;
            figureRight = `${inr(Math.max(0, g.targetLow - g.current))} to low target`;
          } else {
            targetForPct = g.target || 1;
            subText = `Target: ${inr(g.target || 0)}`;
            figureRight = `${inr(Math.max(0, (g.target || 0) - g.current))} remaining`;
          }

          const pct = Math.min(100, Math.round((g.current / targetForPct) * 100));
          const currentVal = editingValues[key] !== undefined ? editingValues[key] : g.current;

          return (
            <div key={key} class="card goal-card">
              <div class="stamp">
                <span>
                  {pct}%<br />FUNDED
                </span>
              </div>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '60px' }}>
                <button
                  class="goal-del"
                  onClick={() => onDeleteGoal(key, g.label)}
                  title="Delete goal"
                >
                  ✕
                </button>
                <span>{g.label}</span>
              </h2>
              <div class="goal-sub">{subText}</div>
              <div class="progress-track">
                <div class="progress-fill" style={{ width: `${pct}%` }}></div>
              </div>
              <div class="goal-figures">
                <span>{inr(g.current)} saved</span>
                <span>{figureRight}</span>
              </div>

              <div class="goal-edit-row">
                <input
                  type="number"
                  value={currentVal}
                  onChange={(e) => handleCurrentChange(key, e.target.value)}
                  inputMode="decimal"
                />
                <button onClick={() => handleSaveBalance(key)}>
                  Update balance
                </button>
              </div>

              <div class="goal-actions">
                <button onClick={() => onAddContribution(key, g.label)}>
                  Add contribution
                </button>
              </div>

              {key === 'vehicle' && (
                <div class="price-note">
                  TVS Ntorq on-road roughly ₹1.30-1.55L. RE Hunter 350 on-road roughly ₹1.61-2.17L. Target set to higher end.
                </div>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}
