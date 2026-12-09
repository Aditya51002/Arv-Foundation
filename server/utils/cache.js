// shortcut: per-process cache, needs a shared store if we ever run 2+ instances
const DEFAULT_TTL_MS = 60 * 1000;
const PUBLIC_CACHE_CONTROL = "public, max-age=60, stale-while-revalidate=600";

const store = new Map();
const inflight = new Map();

function get(key) {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() >= entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry.value;
}

function set(key, value, ttlMs = DEFAULT_TTL_MS) {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
  return value;
}

function clear(prefix = "") {
  if (!prefix) {
    store.clear();
    inflight.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
  for (const key of inflight.keys()) {
    if (key.startsWith(prefix)) {
      inflight.delete(key);
    }
  }
}

async function getOrSet(key, loader, ttlMs = DEFAULT_TTL_MS) {
  const cached = get(key);
  if (cached !== undefined) {
    return cached;
  }

  if (inflight.has(key)) {
    return inflight.get(key);
  }

  const promise = (async () => {
    try {
      const value = await loader();
      // Only cache if this inflight entry was not invalidated while awaiting DB
      if (inflight.get(key) === promise) {
        set(key, value, ttlMs);
      }
      return value;
    } finally {
      if (inflight.get(key) === promise) {
        inflight.delete(key);
      }
    }
  })();

  inflight.set(key, promise);
  return promise;
}

module.exports = {
  DEFAULT_TTL_MS,
  PUBLIC_CACHE_CONTROL,
  get,
  set,
  clear,
  getOrSet,
};
