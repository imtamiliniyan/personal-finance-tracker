import React, { useState } from 'react';

export default function Investments({
  state,
  onLogSip,
  onAddInvestment,
  onEditInvestment,
  onDeleteInvestment
}) {
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all');

  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const investments = state?.investments || [];

  // Summary Metrics
  const totalInvested = investments.reduce((sum, item) => sum + (item.investedAmount || 0), 0);
  const totalCurrentValue = investments.reduce((sum, item) => sum + (item.currentValue || 0), 0);
  const totalGain = totalCurrentValue - totalInvested;
  const totalGainPct = totalInvested > 0 ? ((totalGain / totalInvested) * 100).toFixed(1) : 0;
  const monthlySipTotal = investments.reduce((sum, item) => sum + (item.monthlySip || 0), 0);

  const filteredInvestments = investments.filter((item) => {
    if (activeCategoryFilter === 'sip') return item.type === 'sip';
    if (activeCategoryFilter === 'stocks') return item.type === 'stocks';
    if (activeCategoryFilter === 'fd') return item.type === 'fd';
    if (activeCategoryFilter === 'gold') return item.type === 'gold';
    if (activeCategoryFilter === 'pf') return item.type === 'pf';
    return true;
  });

  return (
    <section class="tab active">
      {/* Top Hero Summary */}
      <div class="hero" style={{ background: 'var(--paper)', marginBottom: '16px' }}>
        <div class="month">Wealth & Portfolio Summary</div>
        <div class="hero-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr' }}>
          <div class="hero-stat expense">
            <div class="label">Total Invested Capital</div>
            <div class="value">{inr(totalInvested)}</div>
          </div>
          <div class="hero-stat income">
            <div class="label">Current Market Value</div>
            <div class="value" style={{ color: 'var(--income)' }}>{inr(totalCurrentValue)}</div>
          </div>
          <div class="hero-stat saved">
            <div class="label">Total Overall Gain</div>
            <div class="value" style={{ color: totalGain >= 0 ? 'var(--income)' : 'var(--expense)' }}>
              {totalGain >= 0 ? '+' : ''}{inr(totalGain)} ({totalGainPct}%)
            </div>
          </div>
          <div class="hero-stat">
            <div class="label">Monthly SIP Outflow</div>
            <div class="value" style={{ color: 'var(--brass)' }}>{inr(monthlySipTotal)}/mo</div>
          </div>
        </div>
      </div>

      {/* Category Filters & Add Action */}
      <div class="card" style={{ padding: '14px 18px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div class="toggle-row" style={{ marginBottom: 0, flexWrap: 'wrap' }}>
            <button type="button" class={activeCategoryFilter === 'all' ? 'active' : ''} onClick={() => setActiveCategoryFilter('all')}>
              All Assets ({investments.length})
            </button>
            <button type="button" class={activeCategoryFilter === 'sip' ? 'active' : ''} onClick={() => setActiveCategoryFilter('sip')}>
              Mutual Funds / SIP
            </button>
            <button type="button" class={activeCategoryFilter === 'stocks' ? 'active' : ''} onClick={() => setActiveCategoryFilter('stocks')}>
              Stocks / Demat
            </button>
            <button type="button" class={activeCategoryFilter === 'fd' ? 'active' : ''} onClick={() => setActiveCategoryFilter('fd')}>
              Bank FD / RD
            </button>
            <button type="button" class={activeCategoryFilter === 'gold' ? 'active' : ''} onClick={() => setActiveCategoryFilter('gold')}>
              Gold / SGB
            </button>
            <button type="button" class={activeCategoryFilter === 'pf' ? 'active' : ''} onClick={() => setActiveCategoryFilter('pf')}>
              EPF / PPF / NPS
            </button>
          </div>

          <button type="button" class="btn-primary" onClick={onAddInvestment} style={{ width: 'auto', padding: '8px 16px', fontSize: '13px' }}>
            + Add Investment
          </button>
        </div>
      </div>

      {/* Investment Cards List */}
      {filteredInvestments.length === 0 ? (
        <div class="card">
          <div class="empty-note">No investments found for this category. Tap + Add Investment to add assets to your portfolio.</div>
        </div>
      ) : (
        filteredInvestments.map((item) => {
          const invested = item.investedAmount || 0;
          const current = item.currentValue || 0;
          const gain = current - invested;
          const gainPct = invested > 0 ? ((gain / invested) * 100).toFixed(1) : 0;
          const isPositive = gain >= 0;

          const typeLabel =
            item.type === 'sip'
              ? 'Mutual Fund SIP'
              : item.type === 'stocks'
              ? 'Stocks / Demat'
              : item.type === 'fd'
              ? 'Bank FD / Fixed Deposit'
              : item.type === 'gold'
              ? 'Gold / SGB'
              : 'Provident Fund (EPF/PPF)';

          return (
            <div key={item.id} class="card goal-card">
              <div class="stamp" style={{ borderColor: isPositive ? 'var(--income)' : 'var(--expense)' }}>
                <span style={{ color: isPositive ? 'var(--income)' : 'var(--expense)' }}>
                  {isPositive ? (
                    <>{gainPct}%<br />GAIN</>
                  ) : (
                    <>{gainPct}%<br />LOSS</>
                  )}
                </span>
              </div>

              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '70px' }}>
                <button class="goal-del" onClick={() => onDeleteInvestment(item.id, item.name)} title="Delete investment">✕</button>
                <span>{item.name}</span>
                <button class="goal-del" onClick={() => onEditInvestment(item)} title="Edit valuation" style={{ fontSize: '12px' }}>[Edit Valuation]</button>
              </h2>

              <div class="goal-sub">
                Category: <strong>{typeLabel}</strong> {item.notes ? `· Platform: ${item.notes}` : ''}
              </div>

              <div class="goal-figures" style={{ marginBottom: '12px', marginTop: '6px' }}>
                <span>Invested: <strong>{inr(invested)}</strong></span>
                <span>Current Market Value: <strong style={{ color: 'var(--ink)', fontSize: '15px' }}>{inr(current)}</strong></span>
                <span>Returns: <strong style={{ color: isPositive ? 'var(--income)' : 'var(--expense)' }}>{isPositive ? '+' : ''}{inr(gain)} ({gainPct}%)</strong></span>
              </div>

              <div class="goal-actions" style={{ gap: '8px' }}>
                {item.monthlySip > 0 && (
                  <button onClick={() => onLogSip(item)} style={{ flex: 2, background: 'var(--brass)', color: 'var(--ink)', border: 'none', fontWeight: 600 }}>
                    Log Monthly SIP Payout ({inr(item.monthlySip)})
                  </button>
                )}

                <button onClick={() => onEditInvestment(item)} style={{ flex: 1, borderColor: 'var(--ink)' }}>
                  Update Market Value
                </button>
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
