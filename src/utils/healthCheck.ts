// src/utils/healthCheck.ts

export async function checkBackendHealth(): Promise<{ ok: boolean; message?: string; mode?: string }> {
  try {
    const resp = await fetch('/api/health', { credentials: 'include' });
    if (!resp.ok) {
      return { ok: false, message: `API responded with status ${resp.status}` };
    }
    const data = await resp.json();
    if (data.status !== 'ok') {
      return { ok: false, message: data.message || 'API unhealthy' };
    }

    const mode = data.mode || 'full';
    if (mode === 'needs-seed') {
      const recovery = data.checks?.supabase?.recovery || data.message;
      return { ok: false, mode, message: recovery || 'Database needs seeding' };
    }

    if (mode === 'degraded') {
      const reason = data.checks?.supabase?.reason || data.message;
      return { ok: true, mode, message: reason };
    }

    return { ok: true, mode };
  } catch (err: any) {
    return { ok: false, message: err?.message || 'API unreachable' };
  }
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function waitForBackendHealth(options?: {
  attempts?: number;
  baseDelayMs?: number;
  initialDelayMs?: number;
  maxTotalMs?: number;
  timeoutMs?: number;
  checkFn?: () => Promise<{ ok: boolean; message?: string; mode?: string }>;
}): Promise<{ ok: boolean; message?: string }> {
  const {
    attempts = 4,
    baseDelayMs = 300,
    initialDelayMs = 150,
    maxTotalMs = 5000,
    timeoutMs = 4000,
    checkFn = checkBackendHealth,
  } = options || {};

  const deadline = Date.now() + maxTotalMs;
  let delay = baseDelayMs;
  let lastMessage: string | undefined;
  let timedOut = false;

  const timeoutHandle = timeoutMs > 0 ? setTimeout(() => { timedOut = true; }, timeoutMs) : null;

  if (initialDelayMs > 0) {
    await sleep(initialDelayMs);
  }

  for (let attempt = 0; attempt < attempts && Date.now() <= deadline && !timedOut; attempt++) {
    const result = await checkFn();
    if (result.ok) {
      if (timeoutHandle) clearTimeout(timeoutHandle);
      return result;
    }

    lastMessage = result.message;
    const moreAttemptsAvailable = attempt < attempts - 1;
    const timeRemaining = deadline - Date.now();
    if (!moreAttemptsAvailable || timeRemaining <= 0) {
      break;
    }

    const waitTime = Math.min(delay, timeRemaining);
    await sleep(waitTime);
    delay = Math.min(delay * 2, 1500);
  }

  if (timeoutHandle) clearTimeout(timeoutHandle);
  const fallbackMessage = timedOut
    ? 'Backend/API is unreachable. Core features may be limited.'
    : lastMessage;
  return {
    ok: false,
    message: fallbackMessage || 'API unreachable',
  };
}
