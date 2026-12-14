import React, { useEffect, useRef, useState } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { getEmptyImage } from 'react-dnd-html5-backend';
import { IconArrowUp, IconGripVertical, IconCheck, IconX } from '@tabler/icons';
import Button from 'ui/Button/index';
import SelectMenu from '../SelectMenu';
import RunnerStyles from './RunnerStyles';
import Checkbox from 'ui/Checkbox';
import FolderMenu from '../FolderMenu';
import RequestPicker from '../RequestPicker';

const ROW_TYPE = 'load-test-request-item';

// Same labels and colour classes as the Runner.
const getMethodInfo = (item) => {
  if (item.type === 'graphql-request') return { methodText: 'GQL', methodClass: 'method-gql' };
  const method = item.request?.method || '';
  return {
    methodText: method.length > 5 ? method.substring(0, 3).toUpperCase() : method.toUpperCase(),
    methodClass: `method-${method.toLowerCase()}`
  };
};

// One request row, built like the Runner's: drag handle, checkbox, method, name and folder.
const RequestItem = ({ item, index, isSelected, disabled, onToggle, onMove, number }) => {
  const ref = useRef(null);
  const [dropType, setDropType] = useState(null);

  const determineDropType = (monitor) => {
    const bounds = ref.current?.getBoundingClientRect();
    const offset = monitor.getClientOffset();
    if (!bounds || !offset) return null;
    return offset.y - bounds.top < bounds.height / 2 ? 'above' : 'below';
  };

  const [{ isDragging }, drag, preview] = useDrag({
    type: ROW_TYPE,
    item: { uid: item.uid, index },
    canDrag: !disabled,
    collect: (monitor) => ({ isDragging: monitor.isDragging() })
  });

  const [{ isOver, canDrop }, drop] = useDrop({
    accept: ROW_TYPE,
    canDrop: () => !disabled,
    hover: (dragged, monitor) => setDropType(dragged.uid === item.uid ? null : determineDropType(monitor)),
    drop: (dragged, monitor) => {
      if (dragged.uid === item.uid) return;
      let target = determineDropType(monitor) === 'below' ? index + 1 : index;
      if (dragged.index < target) target -= 1;
      onMove(dragged.uid, target);
      setDropType(null);
    },
    collect: (monitor) => ({ isOver: monitor.isOver(), canDrop: monitor.canDrop() })
  });

  useEffect(() => {
    preview(getEmptyImage(), { captureDraggingState: true });
  }, []);

  useEffect(() => {
    if (!isOver) setDropType(null);
  }, [isOver]);

  drag(drop(ref));
  const { methodText, methodClass } = getMethodInfo(item);
  const classes = [
    'request-item',
    isDragging ? 'is-dragging' : '',
    isSelected ? 'is-selected' : '',
    isOver && canDrop && dropType === 'above' ? 'drop-target-above' : '',
    isOver && canDrop && dropType === 'below' ? 'drop-target-below' : ''
  ].filter(Boolean).join(' ');

  return (
    <div ref={ref} className={classes} data-testid={`load-test-row-${item.uid}`}>
      {number !== undefined && <span className="row-number">{number}</span>}
      <div className="drag-handle">
        <IconGripVertical size={16} strokeWidth={1.5} />
      </div>
      <div
        className="checkbox-container"
        role="checkbox"
        aria-checked={isSelected}
        aria-label={`Include ${item.name}`}
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && onToggle(item.uid)}
        onKeyDown={(event) => {
          if (!disabled && (event.key === ' ' || event.key === 'Enter')) {
            event.preventDefault();
            onToggle(item.uid);
          }
        }}
        data-testid={`load-test-request-${item.uid}`}
      >
        <div className="checkbox">
          {isSelected && <IconCheck className="checkbox-icon" size={12} strokeWidth={3} />}
        </div>
      </div>
      <div className={`method ${methodClass}`}>{methodText}</div>
      <div className="request-name">
        <span>{item.name}</span>
        {item.folderPath && <span className="folder-path">{item.folderPath}</span>}
      </div>
    </div>
  );
};

const SCOPE_OPTIONS = [{ value: 'user', label: 'once per virtual user' }, { value: 'test', label: 'once per test' }];

// Setup or teardown: when they run, the requests in the order listed, and a picker to add more.
const FlowSection = ({ kind, uids, requests, scope, showScopePicker, rootLabel, disabled, onChange, onChangeScope }) => {
  const byUid = new Map(requests.map((item) => [item.uid, item]));
  const chosen = uids.map((uid) => byUid.get(uid)).filter(Boolean);
  const isSetup = kind === 'setup';
  const when = scope === 'user'
    ? (isSetup ? 'each user runs these once, before its first loop' : 'each user runs these once, after its last loop')
    : (isSetup ? 'runs once before the test; its variables go to every user' : 'runs once after the test');
  const moveUp = (index) => {
    const next = [...uids];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    onChange(next);
  };
  return (
    <div className={`flow-section is-${kind}`} data-testid={`load-test-${kind}`}>
      <div className="flow-section-header">
        <span className="flow-section-title">{isSetup ? 'Setup' : 'Teardown'}</span>
        {showScopePicker ? (
          <SelectMenu
            variant="inline"
            value={scope}
            disabled={disabled}
            onChange={onChangeScope}
            testId="load-test-setup-scope"
            ariaLabel="Run setup and teardown"
            title="Applies to both setup and teardown"
            options={SCOPE_OPTIONS}
          />
        ) : (
          <span className="flow-section-scope">{scope === 'user' ? 'once per virtual user' : 'once per test'}</span>
        )}
        <span className="ml-auto shrink-0">
          <RequestPicker
            label={isSetup ? 'Setup' : 'Teardown'}
            triggerText="Add"
            title={isSetup ? 'Requests that run before the loop, such as Login' : 'Requests that run after the loop, such as Logout'}
            testId={`load-test-add-${kind}`}
            requests={requests}
            chosenUids={uids}
            rootLabel={rootLabel}
            disabled={disabled}
            onChange={onChange}
          />
        </span>
      </div>
      <div className="flow-section-hint">{when}</div>
      {chosen.map((item, index) => {
        const { methodText, methodClass } = getMethodInfo(item);
        return (
          <div key={item.uid} className="flow-row">
            <span className="row-number">{index + 1}</span>
            <span className={`method ${methodClass}`}>{methodText}</span>
            <span className="request-name truncate">{item.name}</span>
            <span className="flow-row-actions">
              {index > 0 && (
                <button type="button" disabled={disabled} onClick={() => moveUp(index)} title="Run earlier" aria-label={`Run ${item.name} earlier`}>
                  <IconArrowUp size={12} />
                </button>
              )}
              <button type="button" disabled={disabled} onClick={() => onChange(uids.filter((uid) => uid !== item.uid))} title="Remove" aria-label={`Remove ${item.name} from ${kind}`}>
                <IconX size={12} />
              </button>
            </span>
          </div>
        );
      })}
    </div>
  );
};

// "+ Setup" / "+ Teardown" / "+ Add request": a searchable menu of the collection's requests.
const AddRequestMenu = ({ label, testId, requests, excludedUids, disabled, onAdd, title }) => {
  const options = requests
    .filter((item) => !excludedUids.includes(item.uid))
    .map((item) => ({ value: item.uid, label: item.folderPath ? `${item.folderPath} / ${item.name}` : item.name }));
  return (
    <SelectMenu
      variant="inline"
      searchable
      scroll
      placement="bottom-end"
      value={null}
      options={options}
      disabled={disabled || !options.length}
      onChange={onAdd}
      testId={testId}
      placeholder={`+ ${label}`}
      ariaLabel={`Add a ${label.toLowerCase()} request`}
      title={title}
    />
  );
};

/**
 * Which requests each virtual user runs and in what order, built like the
 * Runner's request list (drag to reorder, select all, reset), plus optional
 * setup and teardown requests. "Folders ▾" ticks or unticks whole folders
 * (subfolders included); "Show selected only" hides the unticked requests so the
 * flow reads top to bottom and is easy to reorder. Reordering never changes the collection.
 */
const RunOrderPanel = ({
  requests,
  excludedUids,
  disabled,
  onToggle,
  onToggleAll,
  onMove,
  onReset,
  setupUids,
  teardownUids,
  setupScope,
  onChangeSetup,
  onChangeTeardown,
  onChangeSetupScope,
  onToggleFolder,
  rootLabel
}) => {
  const selectedCount = requests.filter((item) => !excludedUids.includes(item.uid)).length;
  const allSelected = selectedCount === requests.length && requests.length > 0;
  // "Show selected only": on by itself once something is unticked, until the user chooses.
  const [selectedOnlyChoice, setSelectedOnlyChoice] = useState(null);
  const selectedOnly = selectedOnlyChoice ?? excludedUids.length > 0;
  const shown = selectedOnly ? requests.filter((item) => !excludedUids.includes(item.uid)) : requests;
  const hiddenRequests = requests.filter((item) => excludedUids.includes(item.uid));

  // Dropping at a position in the shown list: place it before the request now there
  // (or right after the last shown one) in the full order.
  const moveShown = (uid, toIndex) => {
    if (!selectedOnly) return onMove(uid, toIndex);
    const full = requests.map((item) => item.uid).filter((value) => value !== uid);
    const visible = shown.map((item) => item.uid).filter((value) => value !== uid);
    const target = toIndex < visible.length ? full.indexOf(visible[toIndex]) : full.indexOf(visible[visible.length - 1]) + 1;
    return onMove(uid, Math.max(0, target));
  };

  return (
    <div className="run-order flex flex-col gap-2" data-testid="load-test-run-order">
      <div className="font-medium text-sm">Run order</div>

      <div className="flow-sections">
        <FlowSection kind="setup" uids={setupUids} requests={requests} scope={setupScope} showScopePicker rootLabel={rootLabel} disabled={disabled} onChange={onChangeSetup} onChangeScope={onChangeSetupScope} />
        <FlowSection kind="teardown" uids={teardownUids} requests={requests} scope={setupScope} rootLabel={rootLabel} disabled={disabled} onChange={onChangeTeardown} onChangeScope={onChangeSetupScope} />
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <FolderMenu requests={requests} excludedUids={excludedUids} rootLabel={rootLabel} disabled={disabled} onToggleFolder={onToggleFolder} />
        <span className="text-xs whitespace-nowrap">
          <Checkbox size="sm" checked={selectedOnly} onChange={(event) => setSelectedOnlyChoice(event.target.checked)} label="Show selected only" data-testid="load-test-selected-only" />
        </span>
      </div>

      <div className="runner-list">
        <RunnerStyles>
          <div className="header">
            <div className="counter" data-testid="load-test-selected-count">{selectedCount} of {requests.length} selected</div>
            <div className="actions">
              <Button variant="ghost" disabled={disabled || !requests.length} onClick={() => onToggleAll(!allSelected)} data-testid="load-test-toggle-all">
                {allSelected ? 'Deselect All' : 'Select All'}
              </Button>
              <Button variant="ghost" disabled={disabled} onClick={onReset} title="Reset selection and order" data-testid="load-test-reset-order">
                Reset
              </Button>
            </div>
          </div>
          <div className="request-list">
            {requests.length === 0 ? (
              <div className="empty-message">No HTTP or GraphQL requests in this collection</div>
            ) : shown.length === 0 ? (
              <div className="empty-message" data-testid="load-test-no-requests">
                No requests yet. Tick folders in Folders ▾ above, or add a request below.
              </div>
            ) : (
              <div className="requests-container">
                {shown.map((item, index) => (
                  <RequestItem
                    key={item.uid}
                    item={item}
                    index={index}
                    number={selectedOnly ? index + 1 : undefined}
                    isSelected={!excludedUids.includes(item.uid)}
                    disabled={disabled}
                    onToggle={onToggle}
                    onMove={moveShown}
                  />
                ))}
              </div>
            )}
            {selectedOnly && hiddenRequests.length > 0 && (
              <div className="add-request-row">
                <AddRequestMenu label="Add request" testId="load-test-add-request" requests={hiddenRequests} excludedUids={[]} disabled={disabled} onAdd={onToggle} />
              </div>
            )}
          </div>
        </RunnerStyles>
      </div>

    </div>
  );
};

export default RunOrderPanel;
