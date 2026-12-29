import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconChevronDown, IconChevronRight, IconFolder } from '@tabler/icons';
import Checkbox from 'ui/Checkbox';
import { buildFolderTree, chosenFolders, flattenTree, nodeState } from '../folderTree';

/**
 * "Folders ▾": the collection's folders as a searchable tree with checkboxes.
 * Ticking a folder runs every request in it, subfolders included; unticking
 * leaves them all out. The button sums up what is chosen ("Auth, Cart").
 * Levels start collapsed, so the menu stays short however deep the collection is.
 */
// The app's themed checkbox, shown only: the row's button takes the click.
const Check = ({ state }) => (
  <span className="pointer-events-none" aria-hidden="true">
    <Checkbox size="sm" checked={state === 'all'} indeterminate={state === 'some'} onChange={() => {}} />
  </span>
);

const FolderMenu = ({ requests, excludedUids, rootLabel, disabled, onToggleFolder }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(() => new Set());
  const ref = useRef(null);
  const tree = useMemo(() => buildFolderTree(requests, rootLabel), [requests, rootLabel]);
  const excluded = new Set(excludedUids);

  // Close when clicking outside or pressing Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const chosen = chosenFolders(tree, excluded);
  const all = tree.length > 0 && tree.every((node) => nodeState(node, excluded).state === 'all');
  const summary = all ? 'All folders' : chosen.length === 0 ? 'None' : chosen.length <= 3 ? chosen.map((node) => node.name).join(', ') : `${chosen.length} folders`;

  const toggleExpanded = (path) => setExpanded((current) => {
    const next = new Set(current);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    return next;
  });

  const search = query.trim().toLowerCase();
  const rows = search
    ? flattenTree(tree).filter((node) => node.name.toLowerCase().includes(search)).map((node) => ({ node, depth: 0, showPath: true }))
    : (function visible(nodes) {
        return nodes.flatMap((node) => [{ node, depth: node.depth }, ...(expanded.has(node.path) ? visible(node.children) : [])]);
      })(tree);

  return (
    <div className="folder-menu" ref={ref}>
      <button type="button" className="folder-menu-button" disabled={disabled} onClick={() => setOpen((value) => !value)} aria-expanded={open} data-testid="load-test-folders">
        <IconFolder size={14} strokeWidth={1.5} />
        <span className="text-muted">Folders</span>
        <span className="folder-menu-summary truncate" data-testid="load-test-folders-summary">{summary}</span>
        <IconChevronDown size={14} strokeWidth={1.5} />
      </button>
      {open && (
        <div className="folder-menu-panel" role="dialog" aria-label="Folders">
          <input className="textbox w-full" placeholder="Search folders" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus data-testid="load-test-folders-search" />
          <div className="folder-menu-rows">
            {rows.length === 0 && <div className="text-xs text-muted p-2">No folder matches “{query}”.</div>}
            {rows.map(({ node, depth, showPath }) => {
              const { state, count } = nodeState(node, excluded);
              const label = node.topLevel ? `${node.name} (top level)` : node.name;
              return (
                <div key={node.path || '__top__'} className="folder-menu-row" style={{ paddingLeft: `${depth * 1}rem` }}>
                  {!showPath && node.children.length > 0 ? (
                    <button type="button" className="folder-menu-expand" onClick={() => toggleExpanded(node.path)} aria-label={expanded.has(node.path) ? `Collapse ${node.name}` : `Expand ${node.name}`}>
                      {expanded.has(node.path) ? <IconChevronDown size={12} strokeWidth={1.5} /> : <IconChevronRight size={12} strokeWidth={1.5} />}
                    </button>
                  ) : <span className="folder-menu-expand" />}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={state === 'all' ? 'true' : state === 'some' ? 'mixed' : 'false'}
                    className="folder-menu-toggle"
                    disabled={disabled}
                    onClick={() => onToggleFolder(node.uids, state !== 'all')}
                    data-testid={`load-test-folder-${node.path || rootLabel}`}
                  >
                    <Check state={state} />
                    <span className="truncate">{label}</span>
                    {showPath && node.depth > 0 && <span className="folder-menu-path truncate">{node.path}</span>}
                  </button>
                  <span className="folder-menu-count">{state === 'some' ? `${count}/${node.uids.length}` : node.uids.length}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default FolderMenu;
