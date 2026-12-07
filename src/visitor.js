/**
 * First-party visitor state: an anonymous id plus visit counting with a
 * session timeout. Storage is injected (localStorage in the browser, a Map in
 * tests, a cookie adapter at the edge), so none of this touches globals.
 */

const KEY = 'pl_visitor';
export const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

function randomId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function load(storage) {
  try {
    return JSON.parse(storage.getItem(KEY) ?? 'null');
  } catch {
    return null; // corrupted or blocked storage: start fresh rather than crash the page
  }
}

/**
 * Record a page view. A new visit starts when the last activity is older than
 * the session timeout.
 */
export function trackVisit(storage, now = Date.now()) {
  const prev = load(storage);
  const visitor = prev
    ? {
        ...prev,
        visitCount: now - prev.lastSeen > SESSION_TIMEOUT_MS ? prev.visitCount + 1 : prev.visitCount,
        lastSeen: now,
      }
    : { id: randomId(), firstSeen: now, lastSeen: now, visitCount: 1 };
  try {
    storage.setItem(KEY, JSON.stringify(visitor));
  } catch {
    /* storage full or disabled: the visitor still works for this page view */
  }
  return visitor;
}

export function resetVisitor(storage) {
  try {
    storage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Turn raw visitor + request facts into the context targeting rules read. */
export function buildContext(visitor, { url, userAgent = '' } = {}) {
  const params = url ? new URL(url).searchParams : new URLSearchParams();
  return {
    visitCount: visitor.visitCount,
    daysSinceFirstVisit: Math.floor((visitor.lastSeen - visitor.firstSeen) / 86_400_000),
    device: /Mobi|Android|iPhone/i.test(userAgent) ? 'mobile' : 'desktop',
    utm: {
      source: params.get('utm_source') ?? undefined,
      medium: params.get('utm_medium') ?? undefined,
      campaign: params.get('utm_campaign') ?? undefined,
    },
  };
}
