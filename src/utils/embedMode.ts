const OVERLAY_MIN_HEIGHT = 680;

export type ParentAuthRole = 'Master Admin' | 'Admin' | string | null;

let currentSyncedRole: ParentAuthRole = null;
const authSyncListeners = new Set<(role: ParentAuthRole) => void>();

export function isEmbedMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('embed') === 'true';
}

export function isParentAdminRole(role: ParentAuthRole): boolean {
  return role === 'Master Admin' || role === 'Admin';
}

export function getSyncedParentRole(): ParentAuthRole {
  return currentSyncedRole;
}

export function subscribeParentAuthSync(
  listener: (role: ParentAuthRole) => void
): () => void {
  authSyncListeners.add(listener);
  return () => {
    authSyncListeners.delete(listener);
  };
}

function hasOpenOverlayInDom(): boolean {
  if (typeof document === 'undefined') return false;
  // Check for fixed modal/drawer backdrops (excluding bottom-right toast)
  const fixedOverlays = document.querySelectorAll('.fixed.inset-0');
  return fixedOverlays.length > 0;
}

export function measureDocumentHeight(minHeight = 0): number {
  if (typeof document === 'undefined') return 0;
  const body = document.body;
  const docEl = document.documentElement;
  const overlayMin = hasOpenOverlayInDom() ? OVERLAY_MIN_HEIGHT : 0;

  const contentHeight = body
    ? Math.max(body.offsetHeight, body.scrollHeight)
    : docEl.scrollHeight;

  return Math.max(Math.ceil(contentHeight), minHeight, overlayMin);
}

let lastPostedHeight = -1;

export function sendIframeHeight(options?: { force?: boolean; minHeight?: number }): void {
  if (typeof window === 'undefined') return;
  if (!isEmbedMode()) return;

  const totalHeight = measureDocumentHeight(options?.minHeight ?? 0);
  if (totalHeight <= 0) return;

  if (!options?.force && totalHeight === lastPostedHeight) {
    return;
  }

  lastPostedHeight = totalHeight;

  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'SET_HEIGHT', height: totalHeight }, '*');
  }
}

export function initEmbedMode(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  if (!isEmbedMode()) {
    return () => {};
  }

  document.documentElement.classList.add('embed-mode');

  let rafId: number | null = null;
  const scheduleHeightUpdate = (force = false) => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
    }
    rafId = window.requestAnimationFrame(() => {
      rafId = null;
      sendIframeHeight({ force });
    });
  };

  const handleDomReady = () => {
    sendIframeHeight({ force: true });
    scheduleHeightUpdate(true);
  };

  const handleLoad = () => {
    sendIframeHeight({ force: true });
  };

  const handleResize = () => {
    scheduleHeightUpdate(true);
  };

  const handleMessage = (event: MessageEvent) => {
    if (!isEmbedMode()) return;
    if (window.parent && event.source !== window.parent && event.source !== window) {
      return;
    }

    const data = event.data;
    if (!data || typeof data !== 'object' || data.type !== 'AUTH_SYNC') {
      return;
    }

    const nextRole: ParentAuthRole =
      typeof data.role === 'string' && data.role.trim() ? data.role.trim() : null;
    currentSyncedRole = nextRole;
    authSyncListeners.forEach((cb) => cb(nextRole));
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', handleDomReady);
  } else {
    handleDomReady();
  }

  window.addEventListener('load', handleLoad);
  window.addEventListener('resize', handleResize);
  window.addEventListener('message', handleMessage);

  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;

  const attachObservers = () => {
    if (!document.body) return;

    if (typeof ResizeObserver !== 'undefined' && !resizeObserver) {
      resizeObserver = new ResizeObserver(() => {
        scheduleHeightUpdate(false);
      });
      resizeObserver.observe(document.body);
    }

    if (typeof MutationObserver !== 'undefined' && !mutationObserver) {
      mutationObserver = new MutationObserver(() => {
        scheduleHeightUpdate(false);
      });
      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: false,
      });
    }
  };

  if (document.body) {
    attachObservers();
  } else {
    document.addEventListener('DOMContentLoaded', attachObservers, { once: true });
  }

  return () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
    }
    document.removeEventListener('DOMContentLoaded', handleDomReady);
    window.removeEventListener('load', handleLoad);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('message', handleMessage);
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
  };
}
