import React, { useRef, useState } from 'react';
import { IconChevronDown } from '@tabler/icons';
import Checkbox from 'ui/Checkbox';
import MenuDropdown from 'ui/MenuDropdown';

/**
 * "Setup ▾" / "Teardown ▾": the collection's requests as a checklist, grouped by
 * folder, with search and a scrolling list. Ticking adds a request to the end of
 * the list (so the order is the order ticked); unticking removes it. The menu
 * stays open while ticking and closes on a click outside or Escape.
 */
const RequestPicker = ({ label, triggerText = label, title, testId, requests, chosenUids, rootLabel, disabled, onChange }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  // MenuDropdown closes after every item click; a tick sets this so that close is skipped.
  const keepOpen = useRef(false);
  const chosen = new Set(chosenUids);

  const toggle = (uid) => {
    keepOpen.current = true;
    onChange(chosen.has(uid) ? chosenUids.filter((value) => value !== uid) : [...chosenUids, uid]);
  };

  const search = query.trim().toLowerCase();
  const matches = requests.filter((item) => !search || `${item.folderPath || ''} ${item.name}`.toLowerCase().includes(search));
  const byFolder = new Map();
  matches.forEach((item) => {
    const folder = item.folderPath || rootLabel;
    if (!byFolder.has(folder)) byFolder.set(folder, []);
    byFolder.get(folder).push(item);
  });
  const items = [...byFolder.entries()].flatMap(([folder, list]) => [
    { id: `folder-${folder}`, type: 'label', label: folder },
    ...list.map((item) => ({
      id: item.uid,
      label: item.name,
      title: item.folderPath ? `${item.folderPath} / ${item.name}` : item.name,
      // The app's themed checkbox, shown only: the menu item takes the click.
      leftSection: (
        <span className="pointer-events-none" aria-hidden="true">
          <Checkbox size="sm" checked={chosen.has(item.uid)} onChange={() => {}} />
        </span>
      ),
      ariaLabel: `${chosen.has(item.uid) ? 'Remove' : 'Add'} ${item.name} ${chosen.has(item.uid) ? 'from' : 'to'} ${label.toLowerCase()}`,
      onClick: () => toggle(item.uid)
    }))
  ]);

  const header = (
    <input
      style={{ width: '100%', padding: '6px 8px', outline: 'none', background: 'transparent', border: 'none' }}
      placeholder="Search requests"
      value={query}
      autoFocus
      onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => event.key !== 'Escape' && event.stopPropagation()}
      aria-label={`Search ${label.toLowerCase()} requests`}
      data-testid={`${testId}-search`}
    />
  );

  const footer = (
    <div className="flex items-center justify-between gap-2 px-2 py-1 text-xs" style={{ opacity: 0.8 }}>
      <span data-testid={`${testId}-count`}>{chosenUids.length} selected</span>
      {chosenUids.length > 0 && (
        <button type="button" className="underline" onClick={() => onChange([])} data-testid={`${testId}-clear`}>Clear</button>
      )}
    </div>
  );

  return (
    <MenuDropdown
      items={items.length ? items : [{ id: '__none', type: 'label', label: 'No matching requests' }]}
      placement="bottom-end"
      header={header}
      footer={footer}
      showTickMark={false}
      opened={open}
      onChange={(next) => {
        if (!next && keepOpen.current) {
          keepOpen.current = false;
          return;
        }
        keepOpen.current = false;
        setOpen(next);
        if (!next) setQuery('');
      }}
      menuClassName="max-h-72 overflow-y-auto"
      disabled={disabled}
      testId={testId}
      data-testid={testId}
    >
      <button type="button" className="select-menu-inline" disabled={disabled} title={title} aria-label={label} data-testid={`${testId}-trigger`}>
        <span>{triggerText}{chosenUids.length > 0 && ` (${chosenUids.length})`}</span>
        <IconChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </MenuDropdown>
  );
};

export default RequestPicker;
