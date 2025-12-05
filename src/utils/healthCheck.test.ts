import * as healthUtils from './healthCheck';

type MockFetchResponse = {
  ok: boolean;
  status: number;
  json?: () => Promise<any>;
};

const originalFetch = globalThis.fetch;

const setMockFetch = (response: MockFetchResponse) => {
  const mock = jest.fn().mockResolvedValue({
    json: async () => ({}),
    ...response,
  });
  globalThis.fetch = mock as unknown as typeof fetch;
  return mock;
};

describe('checkBackendHealth', () => {
  afterEach(() => {
    const mock = globalThis.fetch as unknown as { mockReset?: () => void } | undefined;
    mock?.mockReset?.();
    if (originalFetch) {
      globalThis.fetch = originalFetch;
    } else {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete (globalThis as { fetch?: typeof fetch }).fetch;
    }
  });

  it('returns ok for full mode', async () => {
    setMockFetch({
      ok: true,
      status: 200,
      json: async () => ({ status: 'ok', mode: 'full' }),
    });

    await expect(healthUtils.checkBackendHealth()).resolves.toEqual({ ok: true, mode: 'full' });
  });

  it('returns ok with message for degraded mode', async () => {
    setMockFetch({
      ok: true,
      status: 200,
      json: async () => ({
        status: 'ok',
        mode: 'degraded',
        checks: { supabase: { reason: 'offline' } },
      }),
    });

    await expect(healthUtils.checkBackendHealth()).resolves.toEqual({
      ok: true,
      mode: 'degraded',
      message: 'offline',
    });
  });

  it('fails fast for needs-seed mode', async () => {
    setMockFetch({
      ok: true,
      status: 200,
      json: async () => ({
        status: 'ok',
        mode: 'needs-seed',
        checks: { supabase: { recovery: 'seed db' } },
      }),
    });

    await expect(healthUtils.checkBackendHealth()).resolves.toEqual({
      ok: false,
      mode: 'needs-seed',
      message: 'seed db',
    });
  });

  it('fails when HTTP status is not ok', async () => {
    setMockFetch({ ok: false, status: 503 });

    await expect(healthUtils.checkBackendHealth()).resolves.toEqual({
      ok: false,
      message: 'API responded with status 503',
    });
  });
});

describe('waitForBackendHealth', () => {
  it('propagates the last failure message when retries exhaust', async () => {
    const checkMock = jest.fn().mockResolvedValue({ ok: false, message: 'down' });
    await expect(healthUtils.waitForBackendHealth({
      initialDelayMs: 0,
      baseDelayMs: 0,
      attempts: 2,
      timeoutMs: 1,
      checkFn: checkMock,
    })).resolves.toEqual({
      ok: false,
      message: 'Backend/API is unreachable. Core features may be limited.',
    });
    expect(checkMock).toHaveBeenCalled();
  });

  it('falls back to generic message when no detail is provided', async () => {
    const checkMock = jest.fn().mockResolvedValue({ ok: false });
    await expect(healthUtils.waitForBackendHealth({
      initialDelayMs: 0,
      baseDelayMs: 0,
      attempts: 1,
      timeoutMs: 1,
      checkFn: checkMock,
    })).resolves.toEqual({
      ok: false,
      message: 'API unreachable',
    });
  });
});
