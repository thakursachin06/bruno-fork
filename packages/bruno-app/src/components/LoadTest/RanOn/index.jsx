import React from 'react';
import { IconCloud, IconDeviceLaptop, IconExternalLink } from '@tabler/icons';
import { machineOf, placeOf } from '../runPlace';

/**
 * "Ran on": where this run happened, shown with every result so numbers from a
 * laptop and from CI are never read as the same thing.
 */
const RanOn = ({ runEnvironment, peakCpuPercent }) => {
  if (!runEnvironment) return null;
  const { where } = runEnvironment;
  const Icon = where.kind === 'ci' ? IconCloud : IconDeviceLaptop;
  return (
    <div className="ran-on" data-testid="load-test-ran-on">
      <span className={`ran-on-place is-${where.kind}`} data-testid="load-test-ran-on-place">
        <Icon size={14} strokeWidth={1.5} aria-hidden="true" />
        {placeOf(runEnvironment)}
      </span>
      {where.buildUrl && (
        <a className="ran-on-link" href={where.buildUrl} target="_blank" rel="noreferrer" data-testid="load-test-ran-on-build">
          View build <IconExternalLink size={12} strokeWidth={1.5} aria-hidden="true" />
        </a>
      )}
      <span title="The machine that sent the load">{machineOf(runEnvironment)}</span>
      {peakCpuPercent !== undefined && peakCpuPercent !== null && <span title="Highest CPU use on that machine during the run">peak CPU {Math.round(peakCpuPercent)}%</span>}
    </div>
  );
};

export default RanOn;
