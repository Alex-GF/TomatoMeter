type Options<T> = {
  updates: EventTarget;
  browserWindow: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  browserDocument: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'>;
  read: () => Promise<T>;
  apply: (snapshot: T) => void;
  onError: (error: unknown) => void;
};

// Events are notifications to re-read SPACE, never instructions to change a contract.
export function synchronizeSubscription<T>({ updates, browserWindow, browserDocument, read, apply, onError }: Options<T>) {
  let disposed = false;
  let running = false;
  let requested = false;

  const refresh = async () => {
    if (disposed) return;
    requested = true;
    if (running) return;
    running = true;
    try {
      while (requested && !disposed) {
        requested = false;
        try {
          const snapshot = await read();
          // A newer event arrived during this read: fetch again before applying.
          if (!disposed && !requested) apply(snapshot);
        } catch (error) {
          if (!disposed) onError(error);
        }
      }
    } finally {
      running = false;
    }
  };
  const requestRefresh = () => { void refresh(); };
  const onVisible = () => {
    if (browserDocument.visibilityState === 'visible') void refresh();
  };

  updates.addEventListener('message', requestRefresh);
  updates.addEventListener('open', requestRefresh);
  browserWindow.addEventListener('focus', onVisible);
  browserWindow.addEventListener('online', onVisible);
  browserDocument.addEventListener('visibilitychange', onVisible);
  void refresh();

  return () => {
    disposed = true;
    updates.removeEventListener('message', requestRefresh);
    updates.removeEventListener('open', requestRefresh);
    browserWindow.removeEventListener('focus', onVisible);
    browserWindow.removeEventListener('online', onVisible);
    browserDocument.removeEventListener('visibilitychange', onVisible);
  };
}
