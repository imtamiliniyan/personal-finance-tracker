import React, { useState } from 'react';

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
  // App remounts this component per prompt (key={promptId}), so initialising
  // from defaultValue here is enough - no sync effect needed.
  const [value, setValue] = useState(defaultValue);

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
