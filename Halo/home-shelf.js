// Steam's home shelf also offers games just added to the library and games already uninstalled: it keeps installed
// games, and a new game nobody has played for two days after it was added. Collections are MobX computeds that cannot
// be redefined, so their computation is swapped; the prototype covers collections Steam makes later.
const NEW_FOR_SECONDS = 2 * 24 * 60 * 60;
const SHELF_SOURCES = ["recent", "local-played", "recent-purchased"];
const STALE = 2; // MobX IDerivationState STALE: forces the next read to recompute

const mobxAdmin = (object) =>
  object[Object.getOwnPropertySymbols(object).find((symbol) => String(symbol) === "Symbol(mobx administration)")];
const isOnShelf = (app) =>
  app.installed || (!app.rt_last_time_played && Date.now() / 1000 - app.rt_purchased_time < NEW_FOR_SECONDS);

let isOn = true;
const onShelfOnly = (compute) =>
  function () {
    const apps = compute.call(this);
    return isOn && SHELF_SOURCES.includes(this.id) ? apps.filter(isOnShelf) : apps;
  };

// Right after Steam starts the store is not initialised yet: reading a collection then throws, MobX keeps the error
// and the home page fails to render with it. So the patch waits for the store's Init() (its system collection names).
const READY_POLL_MS = 500;

const patch = (store) => {
  const sources = SHELF_SOURCES.map((id) => store.GetCollection(id));
  const prototype = Object.getPrototypeOf(sources[0]);
  const original = Object.getOwnPropertyDescriptor(prototype, "visibleApps");
  Object.defineProperty(prototype, "visibleApps", { ...original, get: onShelfOnly(original.get) });

  const computeds = sources.map((collection) => mobxAdmin(collection).values_.get("visibleApps"));
  const derivations = computeds.map((computed) => computed.derivation);
  computeds.forEach((computed, i) => {
    computed.derivation = onShelfOnly(derivations[i]);
    recompute(computed);
  });

  return () => {
    Object.defineProperty(prototype, "visibleApps", original);
    computeds.forEach((computed, i) => {
      computed.derivation = derivations[i];
      recompute(computed);
    });
    SHELF_SOURCES.forEach((id) => recompute(mobxAdmin(store.GetCollection(id)).values_.get("visibleApps")));
  };
};

const recompute = (computed) => {
  computed.dependenciesState_ = STALE;
  computed.onBecomeStale_();
};

let unpatch = null;
const poll = setInterval(() => {
  const store = window.opener?.collectionStore;
  if (store?.m_mapSystemCollectionIdToName === undefined) return;
  clearInterval(poll);
  unpatch = patch(store);
}, READY_POLL_MS);

return () => {
  clearInterval(poll);
  isOn = false;
  unpatch?.();
};
