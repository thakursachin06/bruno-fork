import React, { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { IconPlayerPlay, IconPlayerStop } from '@tabler/icons';
import toast from 'react-hot-toast';
import Button from 'ui/Button/index';
import Checkbox from 'ui/Checkbox';
import { startLoadTest, stopLoadTest } from 'providers/ReduxStore/slices/load-tests-actions';
import { DEFAULT_LOAD_TEST_CONFIG, renameLoadTestRun, selectLoadTest, setCompareRun, setLoadTestView, updateLoadTestConfig } from 'providers/ReduxStore/slices/load-tests';
import LoadTestCharts from './LoadTestCharts';
import ProfilePreview from './ProfilePreview';
import RequestTable from './RequestTable';
import RunSummary from './RunSummary';
import SelectMenu from './SelectMenu';
import RunOrderPanel from './RunOrderPanel';
import GroupTabs from './GroupTabs';
import RunTitle from './RunTitle';
import RanOn from './RanOn';
import RunTabLabel from './RunTabLabel';
import CompareRuns from './CompareRuns';
import PassRules from './PassRules';
import RuleResults from './RuleResults';
import GroupTable from './GroupTable';
import { rulesOf, scopeOptions, toThresholds } from './rules';
import { configGroups, newGroup, withEvenShares } from './groups';
import { excludedOf, includedOf, orderedOf, toClassic } from './scenarios';
import { LOAD_BY_OPTIONS, MAX_REQUESTS_PER_SECOND, PROFILE_OPTIONS, buildProfile, describePlan, durationSecOf, isRateMode, markersFor, previewPoints } from './profiles';

const MARKER_LABELS = {
  ramp: ['Ramp-up start', 'Ramp-up end'],
  spike: ['Spike start', 'Spike top', 'Spike end'],
  peak: ['Ramp-up start', 'Peak start', 'Peak end', 'Ramp-down end']
};
import StyledWrapper from './StyledWrapper';

const isRequestItem = (item) => (item.type === 'http-request' || item.type === 'graphql-request') && !item.partial && !item.isTransient;
const bySequence = (a, b) => (a.seq ?? 0) - (b.seq ?? 0) || String(a.name).localeCompare(String(b.name));

// Requests in collection order (folders first, then requests, each by sequence), with their folder path.
const collectRequests = (items = [], folderPath = '') => {
  const folders = items.filter((item) => item.type === 'folder' && !item.isTransient).sort(bySequence);
  const requests = items.filter(isRequestItem).sort(bySequence);
  return [
    ...folders.flatMap((folder) => collectRequests(folder.items || [], folderPath ? `${folderPath} / ${folder.name}` : folder.name)),
    ...requests.map((item) => ({ uid: item.uid, name: item.name, type: item.type, request: { method: item.request?.method }, folderPath }))
  ];
};

const SetupTeardownSummary = ({ summary }) => {
  const entries = summary.groups?.length ? summary.groups : [summary];
  const named = entries.length > 1;
  const describe = (entry, label, part) => {
    if (!part) return null;
    const prefix = named ? `${entry.name} · ` : '';
    if (entry.scope === 'user') {
      return `${prefix}${label} ran ${part.runs.toLocaleString()} time${part.runs === 1 ? '' : 's'} (once per user)${part.failures ? `, ${part.failures} failed: ${part.sampleError}` : ', all passed'}`;
    }
    return `${prefix}${label}: ${(part.results || []).map((result) => `${result.name} ${result.ok ? '✓' : `✗ (${result.error})`}`).join(' → ') || 'not run'}`;
  };
  const failed = summary.skippedTest || entries.some((entry) => entry.setup?.failed || entry.teardown?.failed || entry.setup?.failures || entry.teardown?.failures);
  return (
    <div className={`text-xs ${failed ? 'warning' : 'text-muted'}`} data-testid="load-test-setup-summary">
      {summary.skippedTest && <div className="text-fail font-medium">The test didn't run because setup failed or was stopped. Teardown still ran.</div>}
      {entries.map((entry) => (
        <React.Fragment key={entry.id || 'only'}>
          {describe(entry, 'Setup', entry.setup) && <div>{describe(entry, 'Setup', entry.setup)}</div>}
          {describe(entry, 'Teardown', entry.teardown) && <div>{describe(entry, 'Teardown', entry.teardown)}</div>}
        </React.Fragment>
      ))}
    </div>
  );
};

const NumberField = ({ label, value, onChange, min = 0, step, testId, suffix }) => (
  <label className="flex flex-col gap-1">
    <span className="field-label">{label}</span>
    <span className="flex items-stretch">
      <input className={`textbox w-full ${suffix ? 'with-suffix' : ''}`} type="number" min={min} step={step} value={value} onChange={(e) => onChange(e.target.value)} data-testid={testId} />
      {suffix && <span className="suffix">{suffix}</span>}
    </span>
  </label>
);

const LoadTest = ({ collection }) => {
  const dispatch = useDispatch();

  // Kept in Redux so switching tabs or closing this one doesn't lose the run.
  const loadTest = useSelector(selectLoadTest(collection.uid));
  const config = { ...DEFAULT_LOAD_TEST_CONFIG, ...(loadTest?.config || {}) };
  const status = loadTest?.status || 'idle';
  const { runUid, progress, report, runInfo } = loadTest || {};
  const timeline = loadTest?.timeline || [];
  const {
    scriptsEnabled, sharedSandbox, maxWorkers, profileType, vus, baseVus, rps, baseRps, durationMin,
    thinkTimeMs
  } = config;
  const rateMode = isRateMode(config);
  const rules = rulesOf(config);
  const mode = scriptsEnabled ? 'scenario' : 'quick';

  const allRequests = useMemo(() => collectRequests(collection.items), [collection.items]);
  const knownUids = new Set(allRequests.map((item) => item.uid));

  // Scenarios (stored as "groups"): each a named list of requests with its own setup/teardown
  // and a share of the users. One scenario, "All requests", is the classic setup.
  const groups = configGroups(config);
  const groupViews = groups.map((group) => {
    const ordered = orderedOf(group, allRequests);
    const included = includedOf(group, allRequests);
    return {
      ...group,
      requests: ordered,
      excludedUids: [...excludedOf(group, allRequests)],
      includedRequests: included,
      includedUids: included.map((item) => item.uid),
      setupUids: (group.setupItemUids || []).filter((uid) => knownUids.has(uid)),
      teardownUids: (group.teardownItemUids || []).filter((uid) => knownUids.has(uid)),
      setupScope: group.setupScope || 'test'
    };
  });
  const activeGroup = groupViews.find((group) => group.id === config.activeGroupId) || groupViews[0];
  const { includedRequests } = activeGroup;
  // The scenarios a run uses: all of them, or just one for "Run only this scenario".
  const runViewsFor = (onlyId) => (onlyId ? groupViews.filter((group) => group.id === onlyId) : groupViews);

  const sandboxMode = collection.securityConfig?.jsSandboxMode === 'developer' ? 'developer' : 'safe';
  const reuseSandboxes = Boolean(scriptsEnabled && sharedSandbox && sandboxMode === 'safe');
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;

  const setConfig = (changes) => dispatch(updateLoadTestConfig({ collectionUid: collection.uid, changes }));
  const isActive = status === 'starting' || status === 'running' || status === 'stopping';
  // Tabs: Setup, Pass or fail, Run (opened when a run starts) and Compare. Switching tabs
  // never stops a run; the Run tab's label shows its state from anywhere.
  const view = ['setup', 'rules', 'run', 'compare'].includes(loadTest?.view) ? loadTest.view : 'setup';
  const showSetup = view === 'setup';
  const showRules = view === 'rules';
  const showRun = view === 'run';
  const showCompare = view === 'compare';
  const showView = (next) => dispatch(setLoadTestView({ collectionUid: collection.uid, view: next }));
  const runTitle = loadTest?.runName || `Run ${loadTest?.runNumber || 1}`;
  // The finished run, as the comparison takes it (a snapshot, so a new run doesn't change it).
  const currentRun = status === 'done' && report
    ? { label: runTitle, source: 'run', report: { ...report, collection: collection.name, runName: runTitle } }
    : null;
  const compare = loadTest?.compare || { a: null, b: null };
  const openCompare = () => {
    if (currentRun && !compare.a && !compare.b) dispatch(setCompareRun({ collectionUid: collection.uid, slot: 'b', run: currentRun }));
    showView('compare');
  };

  // Changes to scenarios (materialises the list on first edit). Edits to the selected
  // scenario's requests use the exclusion form (see scenarios.js).
  const updateGroups = (next, extra = {}) => setConfig({ groups: next, ...extra });
  const updateActiveGroup = (changes) => updateGroups(groups.map((group) => (group.id === activeGroup.id ? { ...toClassic(group, allRequests), ...changes } : group)));
  const excludedNow = activeGroup.excludedUids;

  const toggleRequest = (uid) => updateActiveGroup({ excludedItemUids: excludedNow.includes(uid) ? excludedNow.filter((excluded) => excluded !== uid) : [...excludedNow, uid] });
  const toggleAll = (include) => updateActiveGroup({ excludedItemUids: include ? [] : allRequests.map((item) => item.uid) });
  // Tick (include) or untick a whole folder at once.
  const toggleFolder = (uids, include) => updateActiveGroup({
    excludedItemUids: include ? excludedNow.filter((uid) => !uids.includes(uid)) : [...new Set([...excludedNow, ...uids])]
  });
  const moveRequest = (uid, toIndex) => {
    const uids = activeGroup.requests.map((item) => item.uid).filter((value) => value !== uid);
    uids.splice(Math.max(0, Math.min(toIndex, uids.length)), 0, uid);
    updateActiveGroup({ order: uids });
  };
  const resetOrder = () => updateActiveGroup({ order: [], excludedItemUids: [] });

  const addGroup = () => {
    const added = newGroup(`Scenario ${groups.length + 1}`, allRequests.map((item) => item.uid));
    updateGroups(withEvenShares([...groups.map((group) => toClassic(group, allRequests)), added]), { activeGroupId: added.id });
  };
  const duplicateGroup = () => {
    const source = toClassic(groups.find((group) => group.id === activeGroup.id), allRequests);
    const copy = { ...source, id: newGroup('', []).id, name: `${source.name} copy` };
    updateGroups(withEvenShares([...groups, copy]), { activeGroupId: copy.id });
  };
  const deleteGroup = () => {
    const rest = groups.filter((group) => group.id !== activeGroup.id);
    updateGroups(rest.length === 1 ? [{ ...rest[0], share: 100 }] : withEvenShares(rest), { activeGroupId: rest[0].id });
  };

  const folderCount = useMemo(() => new Set(allRequests.map((request) => request.folderPath)).size, [allRequests]);

  const durationLabel = (() => {
    const seconds = durationSecOf(config);
    return seconds >= 60 ? `${Math.round((seconds / 60) * 10) / 10} min` : `${seconds} s`;
  })();
  const planSummary = [
    groups.length > 1 ? `${groups.length} scenarios` : `${includedRequests.length} ${includedRequests.length === 1 ? 'request' : 'requests'}`,
    `${rules.length} ${rules.length === 1 ? 'rule' : 'rules'}`,
    `runs for ${durationLabel}`
  ].join(' · ');

  const groupPayload = (views) => (views.length > 1
    ? {
        groups: views.map((group) => ({
          id: group.id,
          name: group.name,
          share: Number(group.share) || 0,
          itemUids: group.includedUids,
          setupItemUids: group.setupUids,
          teardownItemUids: group.teardownUids,
          setupScope: group.setupScope
        }))
      }
    : { setupItemUids: views[0].setupUids, teardownItemUids: views[0].teardownUids, setupScope: views[0].setupScope || 'test' });

  // Problems that stop a run from starting, with the message to show.
  const startProblem = (views) => {
    const empty = views.find((group) => !group.includedUids.length);
    if (empty) return groups.length > 1 ? `Scenario "${empty.name}" has no requests selected` : 'Select at least one request to run';
    const total = views.reduce((sum, group) => sum + (Number(group.share) || 0), 0);
    if (views.length > 1 && total !== 100) return `Scenario shares add up to ${total}%; they must total 100%`;
    return null;
  };

  // `onlyId` runs a single scenario ("Run only this scenario") without changing the mix.
  const handleStart = (onlyId) => {
    const views = runViewsFor(typeof onlyId === 'string' ? onlyId : undefined);
    const problem = startProblem(views);
    if (problem) {
      toast.error(problem);
      return;
    }

    const runConfig = {
      mode,
      profile: buildProfile(config),
      thinkTimeMs: rateMode ? 0 : Number(thinkTimeMs) || 0,
      sharedSandbox: reuseSandboxes,
      maxWorkers,
      thresholds: toThresholds(rules),
      ...groupPayload(views)
    };
    const itemUids = [...new Set(views.flatMap((group) => group.includedUids))];

    dispatch(startLoadTest({ collectionUid: collection.uid, itemUids, config: runConfig }))
      .catch((error) => toast.error(error?.message || 'Could not start the load test'));
  };

  const handleStop = () => {
    dispatch(stopLoadTest(runUid));
  };

  const plan = describePlan(config);

  return (
    <StyledWrapper className="flex flex-col gap-4 p-4 h-full overflow-auto" data-testid="load-test">
      <div className="load-test-header" data-testid="load-test-header">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="load-test-title">Load test <span className="text-xs text-muted font-normal ml-1">beta</span></div>
            <div className="text-xs text-muted" data-testid="load-test-collection-summary">
              {collection.name} · {allRequests.length} {allRequests.length === 1 ? 'request' : 'requests'} in {folderCount} {folderCount === 1 ? 'folder' : 'folders'} · runs on this machine, outside the app process
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-muted hidden md:inline" data-testid="load-test-plan-summary">{planSummary}</span>
            {isActive ? (
              <Button color="danger" icon={<IconPlayerStop size={16} />} onClick={handleStop} disabled={status !== 'running'} data-testid="load-test-stop">
                {status === 'stopping' ? 'Stopping…' : 'Stop'}
              </Button>
            ) : (
              <Button icon={<IconPlayerPlay size={16} />} onClick={() => handleStart()} data-testid="load-test-start">
                {status === 'idle' ? 'Start run' : 'Run again'}
              </Button>
            )}
          </div>
        </div>
        <div className="load-test-tabs" role="tablist" aria-label="Load test">
          {[
            { id: 'setup', label: 'Setup' },
            { id: 'rules', label: <>Pass or fail<span className="load-test-tab-count">{rules.length}</span></> },
            { id: 'run', label: <RunTabLabel status={status} progress={progress} report={report} /> },
            { id: 'compare', label: 'Compare' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={view === tab.id}
              className={`load-test-tab ${view === tab.id ? 'is-active' : ''}`}
              onClick={() => (tab.id === 'compare' ? openCompare() : showView(tab.id))}
              data-testid={`load-test-tab-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {showCompare && <CompareRuns collectionUid={collection.uid} compare={compare} currentRun={currentRun} />}

      {showSetup && (
        <div className="load-test-columns">
          <fieldset disabled={isActive} className="settings flex flex-col gap-3 min-w-0">
            <div className="font-medium">Set up your load test</div>

            <div className="segmented" role="radiogroup" aria-label="Load by" data-testid="load-test-load-by">
              {LOAD_BY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={(config.loadBy || 'users') === option.value}
                  className={(config.loadBy || 'users') === option.value ? 'active' : ''}
                  onClick={() => setConfig({ loadBy: option.value })}
                  data-testid={`load-test-load-by-${option.value}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="text-xs text-muted -mt-1">
              {rateMode
                ? 'Requests go out on a fixed schedule, whatever the response time. Shows whether the server keeps up with this much traffic.'
                : 'Each user runs the requests in a loop, waiting for every response. Shows how the server behaves with this many people at once.'}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="field-label">Load profile</span>
                <SelectMenu value={profileType} options={PROFILE_OPTIONS} disabled={isActive} onChange={(value) => setConfig({ profileType: value })} testId="load-test-profile" ariaLabel="Load profile" />
              </label>
              {rateMode ? (
                <label className="flex flex-col gap-1">
                  <span className="field-label">{profileType === 'fixed' ? 'Requests per second' : 'Max requests per second'}</span>
                  <input className="textbox" type="number" min="1" max={MAX_REQUESTS_PER_SECOND} value={rps} onChange={(e) => setConfig({ rps: e.target.value })} data-testid="load-test-rps-target" />
                </label>
              ) : (
                <label className="flex flex-col gap-1">
                  <span className="field-label">{profileType === 'fixed' ? 'Virtual users' : 'Max virtual users'}</span>
                  <input className="textbox" type="number" min="1" value={vus} onChange={(e) => setConfig({ vus: e.target.value })} data-testid="load-test-vus" />
                </label>
              )}
              <NumberField label="Test duration" value={durationMin} min={0.1} step="0.5" onChange={(value) => setConfig({ durationMin: value })} testId="load-test-duration" suffix="mins" />
            </div>

            <div className="preview-box">
              <ProfilePreview
                points={previewPoints(config)}
                unit={rateMode ? 'req/s' : 'VUs'}
                durationSec={durationSecOf(config)}
                markers={markersFor(config)}
                markerLabels={MARKER_LABELS[profileType] || []}
                disabled={isActive}
                onMarkerChange={(index, seconds) => {
                  const total = durationSecOf(config);
                  const fractions = markersFor(config).map((value) => value / total);
                  fractions[index] = seconds / total;
                  setConfig({ markers: { ...(config.markers || {}), [profileType]: fractions } });
                }}
              />
              <div className="text-xs text-muted mt-2" data-testid="load-test-plan">{plan}</div>
              {profileType !== 'fixed' && (
                <div className="grid grid-cols-3 gap-3 mt-3">
                  {rateMode
                    ? <NumberField label={profileType === 'ramp' ? 'Initial requests per second' : 'Base requests per second'} value={baseRps} onChange={(value) => setConfig({ baseRps: value })} testId="load-test-base-rps" />
                    : <NumberField label={profileType === 'ramp' ? 'Initial load' : 'Base load'} value={baseVus} onChange={(value) => setConfig({ baseVus: value })} testId="load-test-base-vus" />}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 items-end">
              {!rateMode && (
                <NumberField label="Pause between runs" value={thinkTimeMs} onChange={(value) => setConfig({ thinkTimeMs: value })} testId="load-test-think-time" suffix="ms" />
              )}
              <label className="flex flex-col gap-1">
                <span className="field-label">Workers</span>
                <SelectMenu
                  value={String(maxWorkers || 'auto')}
                  disabled={isActive}
                  onChange={(value) => setConfig({ maxWorkers: value === 'auto' || value === 'max' ? value : Number(value) })}
                  testId="load-test-workers"
                  ariaLabel="Workers"
                  options={[
                    { value: 'auto', label: 'Auto (recommended)' },
                    { value: 'max', label: `Maximum (${Math.max(1, cores - 1)})` },
                    ...Array.from({ length: Math.max(1, cores - 1) }, (_, index) => ({ value: String(index + 1), label: `${index + 1} of ${cores} cores` }))
                  ]}
                />
              </label>
              <div className="flex flex-col gap-0.5 col-span-3">
                <Checkbox size="sm" checked={scriptsEnabled} onChange={(e) => setConfig({ scriptsEnabled: e.target.checked })} label="Run scripts and tests" data-testid="load-test-scripts" />
                <span className="text-xs text-muted pl-6">
                  Off sends each request as prepared once per user: much more load from this machine, but no scripts, variables from responses or tests.
                </span>
              </div>
            </div>
            {scriptsEnabled && sandboxMode === 'safe' && (
              <div className="shared-sandbox" data-testid="load-test-shared-sandbox">
                <div className="flex flex-col gap-0.5">
                  <Checkbox
                    size="sm"
                    checked={Boolean(sharedSandbox)}
                    onChange={(e) => setConfig({ sharedSandbox: e.target.checked })}
                    label={<>Reuse script sandboxes <span className="text-xs text-muted">(experimental)</span></>}
                    data-testid="load-test-shared-sandbox-toggle"
                  />
                  <span className="text-xs text-muted pl-6">
                    Builds each Safe Mode sandbox once and reuses it for later scripts, like Postman. Several times faster with scripts and tests, but scripts stop being fully isolated from each other.
                  </span>
                </div>
              </div>
            )}

          </fieldset>

          <div className="run-order-column flex flex-col gap-3 min-w-0">
            <GroupTabs
              groups={groupViews}
              activeId={activeGroup.id}
              users={rateMode ? Math.max(1, Number(config.rps) || 1) : Math.max(1, Number(vus) || 1)}
              disabled={isActive}
              onSelect={(id) => setConfig({ activeGroupId: id })}
              onAdd={addGroup}
              onRename={(name) => updateActiveGroup({ name })}
              onShare={(share) => updateActiveGroup({ share: share === '' ? '' : Math.max(0, Math.min(100, Math.round(Number(share) || 0))) })}
              onDuplicate={duplicateGroup}
              onDelete={deleteGroup}
              onRunOnly={() => handleStart(activeGroup.id)}
              onBalance={() => updateGroups(withEvenShares(groups))}
            />
            <RunOrderPanel
              requests={activeGroup.requests}
              excludedUids={excludedNow}
              rootLabel={collection.name}
              disabled={isActive}
              onToggle={toggleRequest}
              onToggleAll={toggleAll}
              onToggleFolder={toggleFolder}
              onMove={moveRequest}
              onReset={resetOrder}
              setupUids={activeGroup.setupUids}
              teardownUids={activeGroup.teardownUids}
              setupScope={activeGroup.setupScope}
              onChangeSetup={(uids) => updateActiveGroup({ setupItemUids: uids })}
              onChangeTeardown={(uids) => updateActiveGroup({ teardownItemUids: uids })}
              onChangeSetupScope={(value) => updateActiveGroup({ setupScope: value })}
            />
          </div>
        </div>
      )}

      {showRules && (
        <section className="flex flex-col gap-3 max-w-5xl" data-testid="load-test-pass-criteria">
          <div>
            <div className="font-medium">Pass test if…</div>
            <div className="text-xs text-muted">Each rule checks one number for the whole test, a scenario or a single request.</div>
          </div>
          <PassRules rules={rules} scopes={scopeOptions(groupViews)} disabled={isActive} onChange={(next) => setConfig({ rules: next })} />
        </section>
      )}

      {showRun && status === 'idle' && (
        <div className="text-sm text-muted text-center py-10" data-testid="load-test-no-run">
          No run yet. Set up the test, then press Start run; results appear here as it runs.
        </div>
      )}

      {showRun && status !== 'idle' && (
        <div className="flex flex-col gap-1">
          <RunTitle runName={runTitle} onRename={(name) => dispatch(renameLoadTestRun({ collectionUid: collection.uid, name }))} />
          <RanOn runEnvironment={report?.runEnvironment || progress?.runEnvironment} peakCpuPercent={(report?.machine || progress?.machine)?.peakCpuPercent} />
        </div>
      )}

      {showRun && status === 'failed' && loadTest?.error && (
        <div className="text-fail text-sm" data-testid="load-test-error">{loadTest.error}</div>
      )}

      {showRun && status !== 'idle' && (
        <>
          <RunSummary status={status} phase={loadTest?.phase} report={report} progress={progress} collectionName={collection.name} runName={runTitle} timeline={timeline} onStop={handleStop} />
          <RuleResults rules={report?.thresholds || progress?.thresholds} abortedBy={report?.abortedBy || progress?.abortedBy} live={!report} />
          {runInfo && (
            <details className="run-settings text-xs text-muted" data-testid="load-test-run-info">
              <summary>Run settings</summary>
              {runInfo.mode === 'quick' ? 'Scripts and tests off' : 'Scripts and tests on'}
              {runInfo.groups?.length ? ` · groups: ${runInfo.groups.map((group) => `${group.name} ${group.share}%`).join(', ')}` : `: ${runInfo.items.join(' → ')}`}
              {runInfo.setup?.length > 0 && ` · setup ${runInfo.setupScope === 'user' ? 'per user' : 'once'}: ${runInfo.setup.join(' → ')}`}
              {runInfo.teardown?.length > 0 && ` · teardown ${runInfo.setupScope === 'user' ? 'per user' : 'once'}: ${runInfo.teardown.join(' → ')}`}
            </details>
          )}
          <LoadTestCharts
            timeline={timeline}
            requestNames={report?.byRequest?.map((row) => row.name) || runInfo?.items || []}
            startedAt={report?.startedAt || loadTest?.startedAt || null}
          />
          <GroupTable rows={report?.byGroup || progress?.byGroup} usersByGroup={report?.groups} />
          <RequestTable rows={report?.byRequest || progress?.byRequest} />
          {(report?.warnings || progress?.warnings || []).filter((warning) => !warning.includes('was saturated')).length > 0 && (
            <ul className="warning text-xs list-disc pl-4" data-testid="load-test-warnings">
              {(report?.warnings || progress.warnings).filter((warning) => !warning.includes('was saturated')).map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          )}
          {report?.setupTeardown && <SetupTeardownSummary summary={report.setupTeardown} />}
        </>
      )}
    </StyledWrapper>
  );
};

export default LoadTest;
