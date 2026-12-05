// 새 버전을 감지하고 안전한 시점에 페이지를 자동으로 다시 연다.
export const CURRENT_APP_VERSION = '2026.12.05.01';

export function isNewerVersion(remoteVersion, currentVersion = CURRENT_APP_VERSION) {
  const parse = value => {
    if (typeof value !== 'string' || !/^\d+(?:\.\d+)*$/.test(value)) return null;
    return value.split('.').map(Number);
  };
  const remote = parse(remoteVersion), current = parse(currentVersion);
  if (!remote || !current) return false;
  const length = Math.max(remote.length, current.length);
  for (let i = 0; i < length; i += 1) {
    const a = remote[i] || 0, b = current[i] || 0;
    if (a !== b) return a > b;
  }
  return false;
}

export function startAutoUpdate({
  safeToReload = () => true,
  beforeReload = () => {},
  onAvailable = () => {},
  onApplying = () => {},
  intervalMs = 60_000,
  reloadDelayMs = 800,
  documentRef = globalThis.document,
  windowRef = globalThis.window,
  fetchRef = globalThis.fetch,
} = {}) {
  if (!documentRef || !windowRef || typeof fetchRef !== 'function') {
    return { check: async () => false, tryApply: () => false, stop: () => {}, get pending() { return false; } };
  }

  let pending = false, stopped = false, reloadTimer = null, reloadTarget = null;
  const applyIfSafe = () => {
    if (stopped || !pending || !safeToReload()) return false;
    stopped = true;
    beforeReload();
    onApplying();
    reloadTimer = windowRef.setTimeout(() => { if (reloadTarget) windowRef.location.href = reloadTarget; else windowRef.location.reload(); }, reloadDelayMs);
    return true;
  };
  const check = async () => {
    if (stopped) return false;
    try {
      const url = new URL('version.json', documentRef.baseURI);
      url.searchParams.set('check', String(Date.now()));
      const response = await fetchRef(url, { cache: 'no-store' });
      if (!response.ok) return false;
      const { version } = await response.json();
      if (!isNewerVersion(version)) return false;
      if (!pending) onAvailable(version);
      pending = true;
      applyIfSafe();
      return true;
    } catch {
      return false;
    }
  };
  const onFocus = () => { void check(); };
  windowRef.addEventListener('focus', onFocus);
  const timer = windowRef.setInterval(() => { void check(); }, intervalMs);
  void check();

  return {
    check,
    tryApply: applyIfSafe,
    setReloadTarget(url) { reloadTarget = url || null; },
    stop() {
      stopped = true;
      windowRef.clearInterval(timer);
      windowRef.removeEventListener('focus', onFocus);
      if (reloadTimer !== null) windowRef.clearTimeout(reloadTimer);
    },
    get pending() { return pending; },
  };
}
