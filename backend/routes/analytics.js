import express from 'express';

const router = express.Router();
const inMemoryEvents = [];
const MAX_EVENTS = 500;

router.post('/track', (req, res) => {
  const { event, properties, timestamp } = req.body || {};
  if (!event) {
    return res.status(400).json({ success: false, message: 'event required' });
  }

  const trackedEvent = {
    event,
    properties,
    timestamp: timestamp || Date.now(),
    userId: req.auth?.userId || 'anonymous',
  };

  inMemoryEvents.push(trackedEvent);
  if (inMemoryEvents.length > MAX_EVENTS) {
    inMemoryEvents.shift();
  }

  console.log('[Analytics]', trackedEvent);

  return res.json({ success: true });
});

router.get('/events', (_req, res) => {
  res.json({ events: inMemoryEvents.slice(-100) });
});

export default router;
