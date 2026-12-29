import React from 'react';
import { describeRule, formatRuleValue } from '../rules';

/**
 * The pass/fail rules with their actual values: live during the run, final after it.
 * If a stop-on-fail rule ended the run, a banner says which one and when.
 */
const clock = (seconds = 0) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const resultOf = (rule, live) => {
  if (rule.passed === null || rule.passed === undefined) return { text: live ? 'Waiting' : 'Not run', className: 'text-muted' };
  if (rule.passed) return { text: live ? 'Passing' : 'Passed', className: 'text-pass' };
  return { text: live ? 'Failing' : 'Failed', className: 'text-fail' };
};

const RuleResults = ({ rules = [], abortedBy, live }) => {
  if (!rules.length && !abortedBy) return null;
  return (
    <section className="rule-results flex flex-col gap-2" data-testid="load-test-rule-results">
      {abortedBy && (
        <div className="machine-banner" role="alert" data-testid="load-test-aborted">
          Stopped at {clock(abortedBy.atSec)}: {abortedBy.scopeLabel} {describeRule(abortedBy)} failed, at {formatRuleValue(abortedBy.metric, abortedBy.actual)}.
        </div>
      )}
      <div className="font-medium">Pass or fail{live ? ' (so far)' : ''}</div>
      <table>
        <thead>
          <tr><th>Rule</th><th>Applies to</th><th>Actual</th><th>Result</th></tr>
        </thead>
        <tbody>
          {rules.map((rule, index) => {
            const result = resultOf(rule, live);
            return (
              <tr key={`${rule.scope || 'test'}-${rule.metric}-${index}`} data-testid={`load-test-rule-result-${index}`}>
                <td>{describeRule(rule)}{rule.abortOnFail ? <span className="text-muted"> · stops test</span> : null}</td>
                <td>{rule.scopeLabel || 'Whole test'}</td>
                <td>{formatRuleValue(rule.metric, rule.actual)}</td>
                <td className={result.className}>{result.text}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
};

export default RuleResults;
