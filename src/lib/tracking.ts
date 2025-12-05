type TrackingProperties = Record<string, unknown>;

interface TrackingEvent {
  event: string;
  properties?: TrackingProperties;
  timestamp: number;
}

const inMemoryEvents: TrackingEvent[] = [];
const MAX_BUFFER = 200;
const isBrowser = typeof window !== 'undefined';
const streamDevEvents = Boolean(import.meta.env.VITE_STREAM_ANALYTICS_DEV === 'true');

const enqueue = (payload: TrackingEvent) => {
  inMemoryEvents.push(payload);
  if (inMemoryEvents.length > MAX_BUFFER) {
    inMemoryEvents.shift();
  }
};

const sendToBackend = (payload: TrackingEvent) => {
  if (!isBrowser || typeof fetch !== 'function') return;
  if (import.meta.env.MODE !== 'production' && !streamDevEvents) return;
  if (typeof window !== 'undefined' && !(window as any).__BACKEND_READY__) return;

  fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  }).catch(() => {
    // Never block UX for analytics failures.
  });
};

export const track = (event: string, properties?: TrackingProperties) => {
  if (!event) return;
  const payload: TrackingEvent = {
    event,
    properties,
    timestamp: Date.now(),
  };

  enqueue(payload);

  if (import.meta.env.MODE === 'development') {
    console.debug('[track]', event, properties);
  }

  sendToBackend(payload);
};

export const getTrackedEvents = () => [...inMemoryEvents];

export const clearTrackedEvents = () => {
  inMemoryEvents.length = 0;
};
