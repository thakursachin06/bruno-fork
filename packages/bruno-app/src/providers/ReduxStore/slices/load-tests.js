import { createSlice } from '@reduxjs/toolkit';
import omit from 'lodash/omit';

/**
 * Load-test state, kept per collection so a run keeps reporting while its tab
 * is closed or another tab is open. Everything stored here is plain data:
 * the run itself lives in the main process.
 */

const MAX_TIMELINE_POINTS = 3600;

export const DEFAULT_LOAD_TEST_CONFIG = {
  // Off = Quick mode: each request is prepared once per user and resent, with no scripts or tests.
  scriptsEnabled: true,
  // Safe Mode only: reuse warm script sandboxes between scripts (faster; state can leak between users).
  sharedSandbox: false,
  // 'auto' (one per spare core) or a number: how many workers a run may use.
  maxWorkers: 'auto',
  // Run order as request uids; requests not listed keep collection order after the listed ones.
  order: [],
  // Requests left out; new requests are included by default.
  excludedItemUids: [],
  setupItemUids: [],
  teardownItemUids: [],
  setupScope: 'test',
  // 'users': virtual users loop through the requests; 'rate': requests per second on a schedule.
  loadBy: 'users',
  profileType: 'fixed',
  vus: 20,
  baseVus: 5,
  rps: 100,
  baseRps: 10,
  durationMin: 2,
  // Segment markers per profile, as shares of the duration; empty = defaults.
  markers: {},
  // Pause between a user's runs (virtual users mode).
  thinkTimeMs: 0,
  p95Limit: 500,
  errorRateLimit: 1
};

const createRunState = () => ({
  config: { ...DEFAULT_LOAD_TEST_CONFIG },
  runUid: null,
  // Which tab the Load Test shows: 'setup', 'rules' (pass or fail), 'run' (opened on start) or 'compare'.
  view: 'setup',
  // The two runs being compared: { label, source: 'run' | 'file', fileName?, report } or null.
  compare: { a: null, b: null },
  // Runs started for this collection in this session, for the breadcrumb ("Run 3").
  runNumber: 0,
  // A name the user gave the current run; null shows "Run <number>".
  runName: null,
  status: 'idle', // idle → starting → running → stopping → done | failed
  progress: null,
  timeline: [],
  report: null,
  runInfo: null,
  error: null,
  // Capacity estimate: measured once, then turned into a user limit for the current settings.
  estimate: { status: 'idle', result: null, key: null, error: null }
});

const ensureRun = (state, collectionUid) => {
  if (!state.byCollection[collectionUid]) {
    state.byCollection[collectionUid] = createRunState();
  }
  return state.byCollection[collectionUid];
};

const findRunByUid = (state, runUid) => Object.values(state.byCollection).find((run) => run.runUid === runUid);

export const loadTestsSlice = createSlice({
  name: 'load-tests',
  initialState: {
    byCollection: {}
  },
  reducers: {
    updateLoadTestConfig: (state, action) => {
      const { collectionUid, changes } = action.payload;
      const run = ensureRun(state, collectionUid);
      Object.assign(run.config, changes);
    },
    loadTestStarting: (state, action) => {
      const { collectionUid, runUid } = action.payload;
      const run = ensureRun(state, collectionUid);
      run.runUid = runUid;
      run.view = 'run';
      run.runNumber = (run.runNumber || 0) + 1;
      run.runName = null;
      run.status = 'starting';
      run.phase = null;
      run.startedAt = null;
      run.progress = null;
      run.timeline = [];
      run.report = null;
      run.runInfo = null;
      run.error = null;
    },
    setLoadTestView: (state, action) => {
      const { collectionUid, view } = action.payload;
      ensureRun(state, collectionUid).view = ['rules', 'run', 'compare'].includes(view) ? view : 'setup';
    },
    setCompareRun: (state, action) => {
      const { collectionUid, slot, run } = action.payload;
      const entry = ensureRun(state, collectionUid);
      entry.compare = { a: null, b: null, ...(entry.compare || {}), [slot === 'a' ? 'a' : 'b']: run || null };
    },
    swapCompareRuns: (state, action) => {
      const entry = ensureRun(state, action.payload.collectionUid);
      const { a = null, b = null } = entry.compare || {};
      entry.compare = { a: b, b: a };
    },
    renameLoadTestRun: (state, action) => {
      const { collectionUid, name } = action.payload;
      const trimmed = String(name ?? '').trim();
      ensureRun(state, collectionUid).runName = trimmed || null;
    },
    loadTestAccepted: (state, action) => {
      const run = findRunByUid(state, action.payload.runUid);
      if (run) run.runInfo = action.payload.runInfo;
    },
    loadTestStopping: (state, action) => {
      const run = findRunByUid(state, action.payload.runUid);
      if (run && run.status === 'running') run.status = 'stopping';
    },
    loadTestFailed: (state, action) => {
      const run = findRunByUid(state, action.payload.runUid);
      if (run) {
        run.status = 'failed';
        run.error = action.payload.message;
      }
    },
    loadTestEstimateStarted: (state, action) => {
      const { collectionUid, key } = action.payload;
      const run = ensureRun(state, collectionUid);
      run.estimate = { status: 'running', result: run.estimate?.result || null, key: run.estimate?.key || null, pendingKey: key, error: null };
    },
    loadTestEstimateFinished: (state, action) => {
      const { collectionUid, result } = action.payload;
      const run = ensureRun(state, collectionUid);
      run.estimate = { status: 'done', result, key: run.estimate?.pendingKey ?? null, error: null };
    },
    loadTestEstimateFailed: (state, action) => {
      const { collectionUid, message } = action.payload;
      const run = ensureRun(state, collectionUid);
      run.estimate = { ...(run.estimate || {}), status: 'failed', error: message };
    },
    loadTestEventReceived: (state, action) => {
      const event = action.payload;
      const run = findRunByUid(state, event.runUid);
      if (!run) return;

      switch (event.type) {
        case 'phase':
          run.phase = event.phase;
          break;
        case 'started':
          if (run.status === 'starting') run.status = 'running';
          run.phase = 'load';
          run.startedAt = event.startAt || null;
          break;
        case 'progress': {
          const progress = omit(event, ['type', 'runUid']);
          run.progress = progress;
          if (progress.latest) {
            const index = run.timeline.findIndex((point) => point.second === progress.latest.second);
            if (index >= 0) run.timeline[index] = progress.latest;
            else run.timeline.push(progress.latest);
            run.timeline.sort((a, b) => a.second - b.second);
            if (run.timeline.length > MAX_TIMELINE_POINTS) run.timeline.splice(0, run.timeline.length - MAX_TIMELINE_POINTS);
          }
          break;
        }
        case 'complete':
          run.report = event.report;
          run.timeline = event.report.timeline;
          run.status = 'done';
          break;
        case 'failed':
          run.status = 'failed';
          run.error = event.message;
          break;
      }
    }
  }
});

export const {
  updateLoadTestConfig,
  setLoadTestView,
  setCompareRun,
  swapCompareRuns,
  renameLoadTestRun,
  loadTestStarting,
  loadTestAccepted,
  loadTestStopping,
  loadTestFailed,
  loadTestEstimateStarted,
  loadTestEstimateFinished,
  loadTestEstimateFailed,
  loadTestEventReceived
} = loadTestsSlice.actions;

// Listened to at the store, not in the Load Test tab, so a run keeps updating while its tab is closed.
export const listenForLoadTestEvents = (store) => {
  const ipcRenderer = typeof window !== 'undefined' ? window.ipcRenderer : null;
  if (!ipcRenderer?.on) return () => {};
  return ipcRenderer.on('main:load-test-event', (event) => store.dispatch(loadTestEventReceived(event)));
};

export const selectLoadTest = (collectionUid) => (state) => state.loadTests.byCollection[collectionUid];

export default loadTestsSlice.reducer;
