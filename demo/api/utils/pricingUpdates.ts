import type { Request, Response } from 'express';

// A single authenticated SDK connection serves all demo tabs. Only a refresh
// signal leaves the backend, never the organization key or the event payload.
const subscribers = new Set<Response>();

export function onPricing({ serviceName }: { serviceName: string }) {
  if (serviceName.toLowerCase() === 'tomatometer') notifyPricingChange();
}

export function notifyPricingChange() {
  for (const res of subscribers) res.write('data: refresh\n\n');
}

export function pricingUpdates(_req: Request, res: Response) {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
  });
  res.write(': connected\n\n');
  subscribers.add(res);
  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 25000);
  res.once('close', () => {
    clearInterval(heartbeat);
    subscribers.delete(res);
  });
}
