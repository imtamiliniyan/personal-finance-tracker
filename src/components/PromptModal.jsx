import React, { useState, useEffect } from 'react';

export default function PromptModal({
  isOpen,
  title,
  message,
  defaultValue = '',
  placeholder = '',
  type = 'prompt', // 'prompt' or 'confirm'
  onConfirm,
  onCancel
}) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(type === 'confirm' ? true : value);
  };

  return (
    <div class="modal-overlay" onClick={onCancel}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        {message && <p>{message}</p>}

        <form onSubmit={handleSubmit}>
          {type === 'prompt' && (
            <input
              type={placeholder && placeholder.includes('Rs') ? 'number' : 'text'}
              class="modal-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={placeholder}
              inputMode={placeholder && placeholder.includes('Rs') ? 'decimal' : 'text'}
              autoFocus
            />
          )}

          <div class="modal-buttons">
            <button type="button" class="btn-modal-cancel" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" class="btn-modal-submit">
              {type === 'confirm' ? 'Confirm' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
