import React, { useState, useEffect } from 'react';

export default function AddTransaction({ state, onSaveTx, showToast }) {
  const [activeType, setActiveType] = useState('expense');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR'); // INR | USD | EUR | GBP | AED | SGD
  const [exchangeRate, setExchangeRate] = useState('83.50'); // 1 Foreign = X INR
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [attachment, setAttachment] = useState(null);

  const [showExpenseChips, setShowExpenseChips] = useState(false);
  const [showIncomeChips, setShowIncomeChips] = useState(false);

  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  const defaultRates = {
    USD: 83.50,
    EUR: 90.80,
    GBP: 107.20,
    AED: 22.70,
    SGD: 62.00
  };

  useEffect(() => {
    if (currency !== 'INR' && defaultRates[currency]) {
      setExchangeRate(String(defaultRates[currency]));
    }
  }, [currency]);

  const categories = activeType === 'income'
    ? ['IT Ops Retainer', 'AI Project Payout', 'Other Income']
    : (state?.budget || []).map((b) => b.name).concat(['Other Expense']);

  const selectedCategory = category || categories[0] || 'Other Expense';

  // Process File & Compress Image
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showToast('File too large (max 10MB)');
      return;
    }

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
          const compressed = canvas.toDataURL('image/jpeg', 0.7);
          setAttachment(compressed);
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
    if (!numAmt || numAmt <= 0) {
      showToast('Enter a valid amount');
      return;
    }

    let rate = 1;
    let finalInrAmt = numAmt;

    if (currency !== 'INR') {
      rate = parseFloat(exchangeRate) || defaultRates[currency] || 1;
      finalInrAmt = numAmt * rate;
    }

    let cat = selectedCategory;
    if (selectedCategory === '__custom__') {
      cat = customCategory.trim();
      if (!cat) {
        showToast('Enter a category name');
        return;
      }
    }

    onSaveTx({
      id: Date.now(),
      type: activeType,
      category: cat,
      amount: finalInrAmt, // Stored in INR for master ledger calculations
      originalAmount: currency !== 'INR' ? numAmt : null,
      currency: currency,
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

  const currSymbol = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'AED ',
    SGD: 'S$'
  };

  return (
    <section class="tab active">
      <div class="card">
        <h2>Log transaction</h2>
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
        </div>

        <form onSubmit={handleSubmit}>
          {/* Category Select */}
          <div class="form-group">
            <label>Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setCategory(e.target.value)}
            >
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

          {/* Currency & Amount Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px' }}>
            <div class="form-group">
              <label>Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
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

          {/* Foreign Exchange Rate Calculator Row */}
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
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div class="form-group">
            <label>Note (optional)</label>
            <input
              type="text"
              placeholder="e.g. Swiggy, client invoice..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {/* Receipt Attachment Field */}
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

          <button type="submit" class="btn-primary" style={{ maxWidth: 'none', width: '100%', marginTop: '8px' }}>
            Log transaction
          </button>
        </form>
      </div>

      {/* Recurring Expense Bills */}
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

      {/* Recurring Income Sources */}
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
