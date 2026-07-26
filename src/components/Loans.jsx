import React from 'react';

export default function Loans({
  state,
  onPayEmi,
  onUndoEmi,
  onPayGoldInterest,
  onRepayGoldPrincipal,
  onPayFriendPartial,
  onPayFriendFull,
  onAddLoan,
  onDeleteLoan,
  onEditLoan
}) {
  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const loans = state?.loans || [];

  // Summary Metrics
  let totalLoanValue = 0;
  let totalEmisSum = 0;
  let emiPaidSum = 0;
  let pendingValueToPay = 0;

  loans.forEach((loan) => {
    if (loan.type === 'gold') {
      const remainingPrincipal = Math.max(0, (loan.totalAmount || 0) - (loan.principalPaid || 0));
      totalLoanValue += loan.totalAmount || 0;
      emiPaidSum += loan.principalPaid || 0;
      pendingValueToPay += remainingPrincipal;
    } else if (loan.type === 'friend') {
      const remainingFriend = Math.max(0, (loan.totalAmount || 0) - (loan.amountPaid || 0));
      totalLoanValue += loan.totalAmount || 0;
      emiPaidSum += loan.amountPaid || 0;
      pendingValueToPay += remainingFriend;
    } else {
      // Standard EMI Loan
      const emiAmt = loan.emiAmount || 0;
      const totalEmis = loan.totalEmis || 0;
      const paidEmis = loan.paidEmis || 0;
      const totalVal = loan.totalAmount || emiAmt * totalEmis;
      const paidVal = emiAmt * paidEmis;
      const pendingVal = Math.max(0, totalVal - paidVal);

      totalLoanValue += totalVal;
      totalEmisSum += totalEmis * emiAmt;
      emiPaidSum += paidVal;
      pendingValueToPay += pendingVal;
    }
  });

  return (
    <section class="tab active">
      {/* Top Hero Summary Card */}
      <div class="hero" style={{ background: 'var(--paper)', marginBottom: '16px' }}>
        <div class="month">Loan & Gold Pledge Closure Tracker</div>
        <div class="hero-grid">
          <div class="hero-stat expense">
            <div class="label">Total Borrowed / Loan Value</div>
            <div class="value">{inr(totalLoanValue)}</div>
          </div>
          <div class="hero-stat saved">
            <div class="label">Total Repaid / Paid Value</div>
            <div class="value" style={{ color: 'var(--income)' }}>{inr(emiPaidSum)}</div>
          </div>
          <div class="hero-stat">
            <div class="label">Pending Principal Balance</div>
            <div class="value" style={{ color: pendingValueToPay > 0 ? 'var(--expense)' : 'var(--income)' }}>
              {inr(pendingValueToPay)}
            </div>
          </div>
          <div class="hero-stat">
            <div class="label">Active Liabilities</div>
            <div class="value" style={{ color: 'var(--brass)' }}>{loans.length} Accounts</div>
          </div>
        </div>
      </div>

      {/* Header Actions */}
      <div class="card" style={{ padding: '14px 18px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>Debt Accounts</h2>
          <button type="button" class="btn-primary" onClick={onAddLoan} style={{ width: 'auto', padding: '8px 16px', fontSize: '13px' }}>
            + Add Loan / Pledge
          </button>
        </div>
      </div>

      {/* Loans List */}
      {loans.length === 0 ? (
        <div class="card">
          <div class="empty-note">No active loans or gold pledges logged. Tap + Add Loan to begin tracking.</div>
        </div>
      ) : (
        loans.map((loan) => {
          if (loan.type === 'gold') {
            // Gold Loan Pledge Card
            const principalPaid = loan.principalPaid || 0;
            const remainingPrincipal = Math.max(0, (loan.totalAmount || 0) - principalPaid);
            const isReleased = remainingPrincipal <= 0;
            const pct = Math.min(100, Math.round((principalPaid / loan.totalAmount) * 100));

            return (
              <div key={loan.id} class="card goal-card">
                <div class="stamp" style={{ borderColor: isReleased ? 'var(--income)' : 'var(--brass)' }}>
                  <span style={{ color: isReleased ? 'var(--income)' : 'var(--brass)' }}>
                    {isReleased ? (
                      <>GOLD<br />RELEASED</>
                    ) : (
                      <>PLEDGED<br />GOLD</>
                    )}
                  </span>
                </div>

                <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '70px' }}>
                  <button class="goal-del" onClick={() => onDeleteLoan(loan.id, loan.name)} title="Delete pledge account">✕</button>
                  <span>{loan.name}</span>
                  <button class="goal-del" onClick={() => onEditLoan(loan)} title="Edit loan details" style={{ fontSize: '12px' }}>[Edit]</button>
                </h2>

                <div class="goal-sub">
                  Bank: <strong>{loan.lender || 'Karur Vysya Bank'}</strong> &nbsp;·&nbsp; Gold Weight: <strong>{loan.goldGrams || 24}g ({Math.round((loan.goldGrams || 24) / 8)} pavan)</strong>
                </div>

                <div class="progress-track" style={{ height: '10px' }}>
                  <div class="progress-fill" style={{ width: `${pct}%`, background: isReleased ? 'var(--income)' : 'var(--brass)' }}></div>
                </div>

                <div class="goal-figures" style={{ marginBottom: '12px' }}>
                  <span>Borrowed: <strong>{inr(loan.totalAmount)}</strong></span>
                  <span>Repaid: <strong>{inr(principalPaid)}</strong> ({pct}%)</span>
                  <span>Pending: <strong style={{ color: isReleased ? 'var(--income)' : 'var(--expense)' }}>{inr(remainingPrincipal)}</strong></span>
                </div>

                {!isReleased ? (
                  <div class="goal-actions" style={{ gap: '8px' }}>
                    <button onClick={() => onPayGoldInterest(loan)} style={{ flex: 1 }}>
                      Pay Monthly Interest ({inr(loan.monthlyInterest)})
                    </button>
                    <button onClick={() => onRepayGoldPrincipal(loan)} style={{ flex: 1, background: 'var(--brass)', color: 'var(--ink)', border: 'none', fontWeight: 600 }}>
                      Repay Principal (Release Gold)
                    </button>
                  </div>
                ) : (
                  <div class="price-note" style={{ color: 'var(--income)', fontWeight: 600 }}>
                    Principal fully repaid! Gold items released from {loan.lender}.
                  </div>
                )}
              </div>
            );
          } else if (loan.type === 'friend') {
            // Friend Loan Card
            const amountPaid = loan.amountPaid || 0;
            const remaining = Math.max(0, (loan.totalAmount || 0) - amountPaid);
            const isClosed = remaining <= 0;
            const pct = Math.min(100, Math.round((amountPaid / loan.totalAmount) * 100));

            return (
              <div key={loan.id} class="card goal-card">
                <div class="stamp" style={{ borderColor: isClosed ? 'var(--income)' : 'var(--brass)' }}>
                  <span style={{ color: isClosed ? 'var(--income)' : 'var(--brass)' }}>
                    {isClosed ? (
                      <>FULLY<br />REPAID</>
                    ) : (
                      <>FRIEND<br />LOAN</>
                    )}
                  </span>
                </div>

                <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '70px' }}>
                  <button class="goal-del" onClick={() => onDeleteLoan(loan.id, loan.name)} title="Delete friend loan">✕</button>
                  <span>{loan.name}</span>
                  <button class="goal-del" onClick={() => onEditLoan(loan)} title="Edit loan details" style={{ fontSize: '12px' }}>[Edit]</button>
                </h2>

                <div class="goal-sub">
                  Lender: <strong>{loan.lender || 'Person1'}</strong> &nbsp;·&nbsp; Terms: <strong>0% Interest (Flexible Partial Payments)</strong>
                </div>

                <div class="progress-track" style={{ height: '10px' }}>
                  <div class="progress-fill" style={{ width: `${pct}%`, background: isClosed ? 'var(--income)' : 'var(--brass)' }}></div>
                </div>

                <div class="goal-figures" style={{ marginBottom: '12px' }}>
                  <span>Total Borrowed: <strong>{inr(loan.totalAmount)}</strong></span>
                  <span>Paid: <strong>{inr(amountPaid)}</strong> ({pct}%)</span>
                  <span>Remaining: <strong style={{ color: isClosed ? 'var(--income)' : 'var(--expense)' }}>{inr(remaining)}</strong></span>
                </div>

                {!isClosed ? (
                  <div class="goal-actions" style={{ gap: '8px' }}>
                    <button onClick={() => onPayFriendPartial(loan)} style={{ flex: 1 }}>
                      Pay Partially
                    </button>
                    <button onClick={() => onPayFriendFull(loan)} style={{ flex: 1, background: 'var(--brass)', color: 'var(--ink)', border: 'none', fontWeight: 600 }}>
                      Pay Full ({inr(remaining)})
                    </button>
                  </div>
                ) : (
                  <div class="price-note" style={{ color: 'var(--income)', fontWeight: 600 }}>
                    Loan from {loan.lender} fully repaid!
                  </div>
                )}
              </div>
            );
          } else {
            // Standard Bank EMI Loan Card
            const emiAmt = loan.emiAmount || 0;
            const totalEmis = loan.totalEmis || 0;
            const paidEmis = loan.paidEmis || 0;
            const remainingEmis = Math.max(0, totalEmis - paidEmis);
            const totalVal = loan.totalAmount || emiAmt * totalEmis;
            const paidVal = emiAmt * paidEmis;
            const pendingVal = Math.max(0, totalVal - paidVal);
            const isClosed = remainingEmis === 0;

            const pct = Math.min(100, Math.round((paidEmis / (totalEmis || 1)) * 100));

            return (
              <div key={loan.id} class="card goal-card">
                <div class="stamp" style={{ borderColor: isClosed ? 'var(--income)' : 'var(--expense)' }}>
                  <span style={{ color: isClosed ? 'var(--income)' : 'var(--expense)' }}>
                    {isClosed ? (
                      <>LOAN<br />CLOSED</>
                    ) : (
                      <>ACTIVE<br />EMI</>
                    )}
                  </span>
                </div>

                <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '70px' }}>
                  <button class="goal-del" onClick={() => onDeleteLoan(loan.id, loan.name)} title="Delete EMI loan">✕</button>
                  <span>{loan.name}</span>
                  <button class="goal-del" onClick={() => onEditLoan(loan)} title="Edit loan details" style={{ fontSize: '12px' }}>[Edit]</button>
                </h2>

                <div class="goal-sub">
                  Bank / Lender: <strong>{loan.lender || 'Bank'}</strong> &nbsp;·&nbsp; Monthly EMI: <strong>{inr(emiAmt)}</strong>
                </div>

                <div class="progress-track" style={{ height: '10px' }}>
                  <div class="progress-fill" style={{ width: `${pct}%`, background: isClosed ? 'var(--income)' : 'var(--expense)' }}></div>
                </div>

                <div class="goal-figures">
                  <span>EMIs Paid: <strong>{paidEmis} / {totalEmis}</strong> ({pct}%)</span>
                  <span>Paid Value: <strong>{inr(paidVal)}</strong></span>
                  <span>Pending Value: <strong style={{ color: isClosed ? 'var(--income)' : 'var(--expense)' }}>{inr(pendingVal)}</strong></span>
                </div>

                {!isClosed ? (
                  <div class="goal-actions" style={{ gap: '8px', marginTop: '12px' }}>
                    <button onClick={() => onUndoEmi(loan)} style={{ flex: 1, color: 'var(--expense)', borderColor: 'var(--expense)' }} title="Undo / Revert last EMI payment (-1)">
                      - Revert EMI (-1)
                    </button>
                    <button onClick={() => onPayEmi(loan)} style={{ flex: 2, background: 'var(--brass)', color: 'var(--ink)', border: 'none', fontWeight: 600 }}>
                      Pay EMI (+1): {inr(emiAmt)}
                    </button>
                  </div>
                ) : (
                  <div class="price-note" style={{ color: 'var(--income)', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>All {totalEmis} EMIs completed! Loan fully closed.</span>
                    <button onClick={() => onUndoEmi(loan)} style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '11px', cursor: 'pointer', textDecoration: 'underline' }}>
                      Revert last EMI
                    </button>
                  </div>
                )}
              </div>
            );
          }
        })
      )}
    </section>
  );
}
