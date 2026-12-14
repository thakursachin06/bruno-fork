/**
 * Which requests a scenario (stored as a "group") runs.
 *
 * A scenario runs every request in the collection except `excludedItemUids`, in
 * `order` (uids not listed follow in collection order). Setups saved by an earlier
 * version may instead list linked `folders` and single `itemUids`; `toClassic`
 * turns those into the exclusion form on the first edit.
 *
 * Requests carry `folderPath` ('' for requests at the collection root).
 */

// The saved order first, then any requests it doesn't mention, in collection order.
export const applyOrder = (requests, order = []) => {
  const byUid = new Map(requests.map((item) => [item.uid, item]));
  const ordered = order.map((uid) => byUid.get(uid)).filter(Boolean);
  const listed = new Set(ordered.map((item) => item.uid));
  return [...ordered, ...requests.filter((item) => !listed.has(item.uid))];
};

const isPicked = (scenario) => Array.isArray(scenario.folders) || Array.isArray(scenario.itemUids);

// Uids the scenario leaves out (for older picked setups: everything not picked).
export const excludedOf = (scenario, allRequests) => {
  const excluded = new Set(scenario.excludedItemUids || []);
  if (isPicked(scenario)) {
    const folders = new Set(scenario.folders || []);
    const items = new Set(scenario.itemUids || []);
    allRequests.forEach((request) => {
      if (!folders.has(request.folderPath) && !items.has(request.uid)) excluded.add(request.uid);
    });
  }
  return excluded;
};

// Every request in run order, and the ones the scenario runs.
export const orderedOf = (scenario, allRequests) => applyOrder(allRequests, scenario.order);
export const includedOf = (scenario, allRequests) => {
  const excluded = excludedOf(scenario, allRequests);
  return orderedOf(scenario, allRequests).filter((request) => !excluded.has(request.uid));
};

// The exclusion form of a scenario, ready to edit.
export const toClassic = (scenario, allRequests) => {
  const rest = { ...scenario };
  delete rest.folders;
  delete rest.itemUids;
  return { ...rest, excludedItemUids: [...excludedOf(scenario, allRequests)] };
};

// "uses Auth, Cart, Checkout": the folders its requests come from.
