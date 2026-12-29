import React, { useState } from 'react';
import { IconPencil } from '@tabler/icons';

/**
 * The run's name at the top of the Run tab. Click the pencil (or double-click the
 * name) to rename: Enter or leaving the field saves, Escape cancels, and an empty
 * name restores "Run <n>".
 */
const RunTitle = ({ runName, onRename }) => {
  const [draft, setDraft] = useState(null);
  const editing = draft !== null;

  const save = () => {
    if (draft !== null && draft.trim() !== runName) onRename(draft);
    setDraft(null);
  };
  const handleKeyDown = (event) => {
    if (event.key === 'Enter') save();
    if (event.key === 'Escape') setDraft(null);
  };

  return (
    <div className="run-title" data-testid="load-test-run-title">
      {editing ? (
        <input
          className="run-title-input textbox"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={save}
          onKeyDown={handleKeyDown}
          maxLength={80}
          aria-label="Run name"
          autoFocus
          data-testid="load-test-run-name-input"
        />
      ) : (
        <>
          <span className="run-title-name" title="Double-click to rename" onDoubleClick={() => setDraft(runName)} data-testid="load-test-run-name">
            {runName}
          </span>
          <button type="button" className="run-title-rename" onClick={() => setDraft(runName)} title="Rename run" aria-label="Rename run" data-testid="load-test-rename-run">
            <IconPencil size={14} strokeWidth={1.5} />
          </button>
        </>
      )}
    </div>
  );
};

export default RunTitle;
