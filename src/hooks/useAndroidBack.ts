import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useEffect } from 'react';

type BackHandler = () => void;

// Sheets and dialogs are not routes, so they register here while they are open.
// The most recently opened overlay wins, just like the visual stacking order.
const handlers: BackHandler[] = [];

export function registerBackHandler(handler: BackHandler): () => void {
  handlers.push(handler);
  return () => {
    const index = handlers.lastIndexOf(handler);
    if (index >= 0) handlers.splice(index, 1);
  };
}

/**
 * Android's back button/gesture should close the top overlay, then walk the
 * HashRouter history, and only exit when there is nowhere left to go.
 */
export function useAndroidBack(): void {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let disposed = false;
    let remove: (() => void) | undefined;

    void App.addListener('backButton', ({ canGoBack }) => {
      const handler = handlers[handlers.length - 1];
      if (handler) {
        handler();
        return;
      }
      if (canGoBack) window.history.back();
      else void App.exitApp();
    }).then((listener) => {
      if (disposed) void listener.remove();
      else remove = () => void listener.remove();
    });

    return () => {
      disposed = true;
      remove?.();
    };
  }, []);
}
