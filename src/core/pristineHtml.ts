/**
 * Captures the pristine, blank document HTML BEFORE React mounts so the
 * "Offline HTML" export button NEVER leaks user-typed secrets or live DOM state
 * (D2 Finding #3 fix). Works both on HTTPS and when opened directly from file://.
 */
let pristineHtmlSnapshot: string | null = null;

export function capturePristineHtml(): void {
  if (typeof document === 'undefined' || pristineHtmlSnapshot !== null) return;
  const clone = document.documentElement.cloneNode(true) as HTMLElement;
  const root = clone.querySelector('#root');
  if (root) {
    root.innerHTML = '';
  }
  pristineHtmlSnapshot = `<!doctype html>\n${clone.outerHTML}`;
}

export function getPristineOfflineHtml(): string {
  if (pristineHtmlSnapshot) return pristineHtmlSnapshot;
  if (typeof document === 'undefined') return '';
  const clone = document.documentElement.cloneNode(true) as HTMLElement;
  const root = clone.querySelector('#root');
  if (root) {
    root.innerHTML = '';
  }
  return `<!doctype html>\n${clone.outerHTML}`;
}
