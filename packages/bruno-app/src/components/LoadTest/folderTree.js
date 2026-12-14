/**
 * The collection's folders as a tree, for ticking whole folders (subfolders
 * included) in the run order. Built from the requests' `folderPath`
 * ("Payments / Cards"), in collection order. Requests at the top level of the
 * collection get their own node, labelled with the collection's name.
 */
export const buildFolderTree = (requests, rootLabel) => {
  const roots = [];
  const byPath = new Map();
  let topLevel = null;

  const nodeFor = (path) => {
    if (byPath.has(path)) return byPath.get(path);
    const parts = path.split(' / ');
    const parentPath = parts.slice(0, -1).join(' / ');
    const node = { path, name: parts[parts.length - 1], depth: parts.length - 1, children: [], uids: [] };
    byPath.set(path, node);
    if (parentPath) nodeFor(parentPath).children.push(node);
    else roots.push(node);
    return node;
  };

  requests.forEach((request) => {
    if (!request.folderPath) {
      if (!topLevel) topLevel = { path: '', name: rootLabel, depth: 0, children: [], uids: [], topLevel: true };
      topLevel.uids.push(request.uid);
      return;
    }
    // A request counts for its folder and every folder above it.
    const parts = request.folderPath.split(' / ');
    parts.forEach((_, index) => nodeFor(parts.slice(0, index + 1).join(' / ')).uids.push(request.uid));
  });

  return topLevel ? [...roots, topLevel] : roots;
};

export const flattenTree = (nodes) => nodes.flatMap((node) => [node, ...flattenTree(node.children)]);

// 'all' | 'some' | 'none', and how many of the folder's requests are ticked.
export const nodeState = (node, excluded) => {
  const count = node.uids.filter((uid) => !excluded.has(uid)).length;
  return { count, state: count === 0 ? 'none' : count === node.uids.length ? 'all' : 'some' };
};

// The fewest folders that describe the selection: fully ticked folders, not their subfolders.
export const chosenFolders = (nodes, excluded) => nodes.flatMap((node) => {
  const { state } = nodeState(node, excluded);
  if (state === 'all') return [node];
  if (state === 'some') return chosenFolders(node.children, excluded);
  return [];
});
