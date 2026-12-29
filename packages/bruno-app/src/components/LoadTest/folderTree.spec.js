import { buildFolderTree, chosenFolders, flattenTree, nodeState } from './folderTree';

const requests = [
  { uid: 'card', folderPath: 'Payments / Cards' },
  { uid: 'refund', folderPath: 'Payments / Cards / Refunds' },
  { uid: 'paypal', folderPath: 'Payments / Wallets' },
  { uid: 'charge', folderPath: 'Payments' },
  { uid: 'login', folderPath: 'Auth' },
  { uid: 'health', folderPath: '' }
];

describe('folder tree', () => {
  const tree = buildFolderTree(requests, 'Shop');

  it('nests folders and counts every request below each one', () => {
    expect(tree.map((node) => node.name)).toEqual(['Payments', 'Auth', 'Shop']);
    const payments = tree[0];
    expect(payments.uids.sort()).toEqual(['card', 'charge', 'paypal', 'refund']);
    expect(payments.children.map((node) => node.name)).toEqual(['Cards', 'Wallets']);
    expect(payments.children[0].children[0]).toMatchObject({ name: 'Refunds', depth: 2, uids: ['refund'] });
    expect(flattenTree(tree)).toHaveLength(6);
  });

  it('works out ticked, partly ticked and the folders that sum up the selection', () => {
    const excluded = new Set(['paypal', 'login']);
    expect(nodeState(tree[0], excluded)).toEqual({ count: 3, state: 'some' });
    expect(nodeState(tree[1], excluded).state).toBe('none');
    expect(chosenFolders(tree, excluded).map((node) => node.name)).toEqual(['Cards', 'Shop']);
  });
});
