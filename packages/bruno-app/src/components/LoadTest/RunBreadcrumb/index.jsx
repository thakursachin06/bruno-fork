import React, { useState } from 'react';
import { IconChevronRight, IconPencil } from '@tabler/icons';

/**
 * Top of the run screen: "Load test › Run 3". "Load test" goes back to the setup;
 * the run keeps going there and can be reopened from the setup screen.
 * The run's name can be changed: click the pencil (or double-click the name),
 * Enter or leaving the field saves, Escape cancels, an empty name restores "Run <n>".
 */
const RunBreadcrumb = ({ runName, onBack, onRename }) => {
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
    <nav className="breadcrumb" aria-label="Breadcrumb" data-testid="load-test-breadcrumb">
      <button type="button" className="breadcrumb-link" onClick={onBack} data-testid="load-test-breadcrumb-setup">
        Load test
      </button>
      <IconChevronRight size={14} strokeWidth={1.5} className="breadcrumb-separator" aria-hidden="true" />
      {editing ? (
        <input
          className="breadcrumb-input textbox"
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
          <span
            className="breadcrumb-current"
            aria-current="page"
            title="Double-click to rename"
            onDoubleClick={() => setDraft(runName)}
            data-testid="load-test-breadcrumb-run"
          >
            {runName}
          </span>
          <button type="button" className="breadcrumb-rename" onClick={() => setDraft(runName)} title="Rename run" aria-label="Rename run" data-testid="load-test-rename-run">
            <IconPencil size={14} strokeWidth={1.5} />
          </button>
        </>
      )}
    </nav>
  );
};

export default RunBreadcrumb;
