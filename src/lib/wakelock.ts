let wakeLock: WakeLockSentinel | null = null;

export async function acquireWakeLock(): Promise<void> {
  if (!('wakeLock' in navigator)) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    document.addEventListener('visibilitychange', reacquireOnVisible);
  } catch {
    // Wake lock not granted — screen may sleep
  }
}

export async function releaseWakeLock(): Promise<void> {
  document.removeEventListener('visibilitychange', reacquireOnVisible);
  if (wakeLock) {
    await wakeLock.release();
    wakeLock = null;
  }
}

async function reacquireOnVisible() {
  if (document.visibilityState === 'visible' && wakeLock === null) {
    try {
      wakeLock = await navigator.wakeLock.request('screen');
    } catch {}
  }
}
