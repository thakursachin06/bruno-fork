import React from 'react';

/**
 * The Run tab's label: "Run", plus the state of the current run (a dot and the
 * elapsed time while it runs, then passed or failed), so a run going on in the
 * background is always visible from the other tabs.
 */
const clock = (seconds = 0) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export const runState = ({ status, progress, report }) => {
  if (status === 'starting') return { text: 'starting', tone: 'active' };
  if (status === 'running') return { text: clock(progress?.elapsedSec), tone: 'active' };
  if (status === 'stopping') return { text: 'stopping', tone: 'active' };
  if (status === 'failed') return { text: 'failed', tone: 'fail' };
  if (status !== 'done') return null;
  const rules = report?.thresholds || [];
  if (!rules.length) return { text: 'done', tone: 'muted' };
  return rules.some((rule) => rule.passed === false) ? { text: 'failed', tone: 'fail' } : { text: 'passed', tone: 'pass' };
};

const RunTabLabel = ({ status, progress, report }) => {
  const state = runState({ status, progress, report });
  return (
    <span className="inline-flex items-center gap-1.5">
      Run
      {state && (
        <span className={`run-tab-state run-tab-${state.tone}`} data-testid="load-test-run-tab-state">
          {state.tone === 'active' && <span className="run-tab-dot" aria-hidden="true" />}
          {state.text}
        </span>
      )}
    </span>
  );
};

export default RunTabLabel;
