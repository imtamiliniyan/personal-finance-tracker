import React, { useState, useEffect } from 'react';

// Generate an array of YYYY-MM-DD strings starting from startDate, stepping by frequency,
// for up to maxOccurrences or until endDate (inclusive). Cap at 60.
function generateOccurrenceDates(startDate, frequency, endDate, maxOccurrences) {
  const dates = [];
  const start = new Date(startDate + 'T00:00:00');
  const end = endDate ? new Date(endDate + 'T00:00:00') : null;
  const cap = Math.min(maxOccurrences || 12, 60);

  let current = new Date(start);
  while (dates.length < cap) {
    if (end && current > end) break;
    dates.push(current.toISOString().slice(0, 10));
    if (frequency === 'weekly') {
      current.setDate(current.getDate() + 7);
    } else {
      // monthly — preserve day-of-month, handle month roll
      const day = start.getDate();
      current.setMonth(current.getMonth() + 1);
      // Clamp to end-of-month if needed (e.g. Jan 31 → Feb 28)
      const maxDay = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
      current.setDate(Math.min(day, maxDay));
    }
  }
  return dates;
}

export default function AddTransaction({ state, onSaveTx, onSaveRecurringTxs, showToast }) {
  const [activeType, setActiveType] = useState('expense'); // 'expense' | 'income' | 'recurring'
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [exchangeRate, setExchangeRate] = useState('83.50');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [attachment, setAttachment] = useState(null);

  // Recurring-specific fields
  const [recStartDate, setRecStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [recFrequency, setRecFrequency] = useState('monthly'); // 'monthly' | 'weekly'
  const [recEndMode, setRecEndMode] = useState('count'); // 'count' | 'date'
  const [recCount, setRecCount] = useState('12');
  const [recEndDate, setRecEndDate] = useState('');

  const [showExpenseChips, setShowExpenseChips] = useState(false);
  const [showIncomeChips, setShowIncomeChips] = useState(false);

  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const defaultRates = { USD: 83.50, EUR: 90.80, GBP: 107.20, AED: 22.70, SGD: 62.00 };

  useEffect(() => {
    if (currency !== 'INR' && defaultRates[currency]) {
      setExchangeRate(String(defaultRates[currency]));
    }
  }, [currency]);

  const isRecurring = activeType === 'recurring';

  const expenseCategories = (state?.budget || []).map((b) => b.name).concat(['Other Expense']);
  const incomeCategories = ['IT Ops Retainer', 'AI Project Payout', 'Other Income'];
  const categories = isRecurring || activeType === 'expense' ? expenseCategories : incomeCategories;

  const selectedCategory = category || categories[0] || 'Other Expense';

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { showToast('File too large (max 10MB)'); return; }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target.result;
      if (file.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxW = 800;
          const scale = maxW / img.width;
          canvas.width = Math.min(img.width, maxW);
          canvas.height = img.width > maxW ? img.height * scale : img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setAttachment(canvas.toDataURL('image/jpeg', 0.7));
          showToast('Receipt image attached');
        };
        img.src = result;
      } else {
        setAttachment(result);
        showToast('Document attached');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numAmt = parseFloat(amount);
    if (!numAmt || numAmt <= 0) { showToast('Enter a valid amount'); return; }

    let cat = selectedCategory;
    if (selectedCategory === '__custom__') {
      cat = customCategory.trim();
      if (!cat) { showToast('Enter a category name'); return; }
    }

    if (isRecurring) {
      // --- Recurring mode ---
      if (!recStartDate) { showToast('Enter a start date'); return; }
      const endDate = recEndMode === 'date' ? recEndDate : null;
      const count = recEndMode === 'count' ? parseInt(recCount) || 12 : 60;
      const dates = generateOccurrenceDates(recStartDate, recFrequency, endDate, count);
      if (dates.length === 0) { showToast('No dates generated — check start/end date'); return; }

      const recurringId = 'rec_' + Date.now();
      const txArray = dates.map((d, i) => ({
        id: Date.now() + i + 1,
        type: 'expense',
        category: cat,
        amount: numAmt,
        originalAmount: null,
        currency: 'INR',
        exchangeRate: null,
        date: d,
        note: note.trim() || `${recFrequency === 'monthly' ? 'Monthly' : 'Weekly'} – ${cat}`,
        attachment: null,
        recurring_id: recurringId
      }));

      onSaveRecurringTxs(txArray);
      showToast(`Created ${txArray.length} recurring entries for ${cat}`);

      // Reset recurring fields
      setAmount('');
      setNote('');
      setCategory('');
      setRecCount('12');
      setRecEndDate('');
      return;
    }

    // --- Single transaction mode ---
    let rate = 1;
    let finalInrAmt = numAmt;
    if (currency !== 'INR') {
      rate = parseFloat(exchangeRate) || defaultRates[currency] || 1;
      finalInrAmt = numAmt * rate;
    }

    onSaveTx({
      id: Date.now(),
      type: activeType,
      category: cat,
      amount: finalInrAmt,
      originalAmount: currency !== 'INR' ? numAmt : null,
      currency,
      exchangeRate: currency !== 'INR' ? rate : null,
      date: date || new Date().toISOString().slice(0, 10),
      note: note.trim(),
      attachment: attachment || null
    });

    setAmount('');
    setNote('');
    setAttachment(null);
    showToast(`Logged ${inr(finalInrAmt)}${currency !== 'INR' ? ` (${currency} ${numAmt})` : ''}`);
  };

  const handleChipClick = (catName, plannedAmt, type) => {
    setActiveType(type);
    setCategory(catName);
    setCurrency('INR');
    if (plannedAmt) setAmount(String(plannedAmt));
    setDate(new Date().toISOString().slice(0, 10));
  };

  const currSymbol = { USD: '$', EUR: '€', GBP: '£', AED: 'AED ', SGD: 'S$' };

  // Preview for recurring: how many entries will be created
  const recPreviewCount = (() => {
    if (!isRecurring || !recStartDate) return 0;
    try {
      const endDate = recEndMode === 'date' ? recEndDate : null;
      const count = recEndMode === 'count' ? parseInt(recCount) || 12 : 60;
      return generateOccurrenceDates(recStartDate, recFrequency, endDate, count).length;
    } catch { return 0; }
  })();

  return (
    <section>
      <div class="card">
        <h2>Log transaction</h2>

        {/* Type selector — 3 options */}
        <div class="segmented">
          <button
            type="button"
            class={activeType === 'expense' ? 'active' : ''}
            onClick={() => { setActiveType('expense'); setCategory(''); }}
          >
            Expense
          </button>
          <button
            type="button"
            class={activeType === 'income' ? 'active' : ''}
            onClick={() => { setActiveType('income'); setCategory(''); }}
          >
            Income
          </button>
          <button
            type="button"
            class={activeType === 'recurring' ? 'active' : ''}
            onClick={() => { setActiveType('recurring'); setCategory(''); }}
            title="Generate multiple dated entries for a repeating expense (EMI, rent, etc.)"
          >
            ↺ Recurring
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Category Select */}
          <div class="form-group">
            <label>Category</label>
            <select value={selectedCategory} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value="__custom__">+ Add custom category</option>
            </select>
            {selectedCategory === '__custom__' && (
              <input
                type="text"
                placeholder="Category name..."
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                style={{ marginTop: '8px' }}
                autoFocus
              />
            )}
          </div>

          {/* Amount */}
          {!isRecurring ? (
            <>
              {/* Currency & Amount Row (single mode only) */}
              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px' }}>
                <div class="form-group">
                  <label>Currency</label>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    <option value="INR">₹ INR</option>
                    <option value="USD">$ USD</option>
                    <option value="EUR">€ EUR</option>
                    <option value="GBP">£ GBP</option>
                    <option value="AED">AED</option>
                    <option value="SGD">S$ SGD</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Amount ({currency === 'INR' ? '₹' : currSymbol[currency] || currency})</label>
                  <input
                    type="number"
                    placeholder="0"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Foreign Exchange Rate Calculator */}
              {currency !== 'INR' && (
                <div style={{ background: 'var(--paper-2)', padding: '12px', borderRadius: '9px', border: '1px solid var(--line)', marginBottom: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', alignItems: 'center' }}>
                    <div class="form-group" style={{ marginBottom: 0 }}>
                      <label style={{ fontSize: '10px' }}>Exchange Rate (1 {currency} = ₹ INR)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={exchangeRate}
                        onChange={(e) => setExchangeRate(e.target.value)}
                      />
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', textAlign: 'right', color: 'var(--income)', fontWeight: 600 }}>
                      = {inr((parseFloat(amount) || 0) * (parseFloat(exchangeRate) || 1))} INR
                    </div>
                  </div>
                </div>
              )}

              <div class="form-group">
                <label>Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </>
          ) : (
            /* ---- Recurring mode fields ---- */
            <div style={{ background: 'var(--paper-2)', padding: '14px', borderRadius: '10px', border: '1px solid var(--line)', marginBottom: '14px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--brass)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>
                ↺ Recurring Setup
              </div>

              <div class="form-group">
                <label>Amount (₹ INR)</label>
                <input
                  type="number"
                  placeholder="0"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div class="form-group">
                  <label>Start date</label>
                  <input
                    type="date"
                    value={recStartDate}
                    onChange={(e) => setRecStartDate(e.target.value)}
                    required
                  />
                </div>
                <div class="form-group">
                  <label>Frequency</label>
                  <select value={recFrequency} onChange={(e) => setRecFrequency(e.target.value)}>
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>

              {/* End condition toggle */}
              <div class="form-group">
                <label>End condition</label>
                <div class="toggle-row" style={{ marginBottom: '8px' }}>
                  <button
                    type="button"
                    class={recEndMode === 'count' ? 'active' : ''}
                    onClick={() => setRecEndMode('count')}
                  >
                    Number of occurrences
                  </button>
                  <button
                    type="button"
                    class={recEndMode === 'date' ? 'active' : ''}
                    onClick={() => setRecEndMode('date')}
                  >
                    End date
                  </button>
                </div>

                {recEndMode === 'count' ? (
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={recCount}
                    onChange={(e) => setRecCount(e.target.value)}
                    placeholder="e.g. 12"
                  />
                ) : (
                  <input
                    type="date"
                    value={recEndDate}
                    onChange={(e) => setRecEndDate(e.target.value)}
                  />
                )}
              </div>

              {/* Live preview */}
              {recPreviewCount > 0 && (
                <div style={{
                  marginTop: '8px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  background: 'rgba(169,129,43,0.1)',
                  border: '1px solid var(--brass)',
                  fontSize: '12px',
                  color: 'var(--ink-soft)',
                  fontFamily: 'var(--font-mono)'
                }}>
                  Will create <strong style={{ color: 'var(--ink)' }}>{recPreviewCount}</strong> entries
                  {amount && parseFloat(amount) > 0
                    ? ` · ${inr(parseFloat(amount) * recPreviewCount)} total`
                    : ''}
                </div>
              )}
            </div>
          )}

          <div class="form-group">
            <label>Note (optional)</label>
            <input
              type="text"
              placeholder={isRecurring ? 'e.g. Daikin AC EMI, House Rent...' : 'e.g. Swiggy, client invoice...'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {/* Receipt Attachment — only for single transactions */}
          {!isRecurring && (
            <div class="form-group">
              <label>Attach Receipt / Invoice (Optional)</label>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={handleFileChange}
                style={{ padding: '8px' }}
              />
              {attachment && (
                <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {attachment.startsWith('data:image/') ? (
                    <img
                      src={attachment}
                      alt="Thumbnail Preview"
                      style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--line)' }}
                    />
                  ) : (
                    <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--brass)' }}>
                      PDF Document Attached
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    class="btn-secondary"
                    style={{ width: 'auto', padding: '4px 8px', fontSize: '11px', marginTop: 0, color: 'var(--expense)' }}
                  >
                    Remove Receipt
                  </button>
                </div>
              )}
            </div>
          )}

          <button type="submit" class="btn-primary" style={{ maxWidth: 'none', width: '100%', marginTop: '8px' }}>
            {isRecurring
              ? `Create ${recPreviewCount > 0 ? recPreviewCount : ''} recurring entries`
              : 'Log transaction'}
          </button>
        </form>
      </div>

      {/* Recurring bills quick-log chips */}
      <div class="card">
        <div class="quickadd-head" onClick={() => setShowExpenseChips(!showExpenseChips)}>
          <span>Recurring bills (one-tap log)</span>
          <span>{showExpenseChips ? '−' : '+'}</span>
        </div>
        {showExpenseChips && (
          <div class="chips-grid" style={{ display: 'flex' }}>
            {(state?.budget || []).map((b) => (
              <button
                key={b.name}
                type="button"
                class="chip"
                onClick={() => handleChipClick(b.name, b.planned, 'expense')}
              >
                {b.name} · {inr(b.planned)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Income sources quick-fill chips */}
      <div class="card">
        <div class="quickadd-head" onClick={() => setShowIncomeChips(!showIncomeChips)}>
          <span>Income sources (one-tap prefill)</span>
          <span>{showIncomeChips ? '−' : '+'}</span>
        </div>
        {showIncomeChips && (
          <div class="chips-grid" style={{ display: 'flex' }}>
            {[
              { name: 'IT Ops Retainer', amt: 70000 },
              { name: 'AI Project Payout', amt: '' }
            ].map((item) => (
              <button
                key={item.name}
                type="button"
                class="chip"
                onClick={() => handleChipClick(item.name, item.amt, 'income')}
              >
                {item.amt ? `${item.name} · ${inr(item.amt)}` : item.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
