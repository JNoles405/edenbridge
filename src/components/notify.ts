// Phone and desktop notifications, from the page itself: no push server. They
// arrive while Edenbridge is open in the background (another tab, or the app
// switched away from on a phone), not after it is closed; a phone may also
// pause a page it has put to sleep. Sent only when the page is hidden, so they
// never nag while you play.

import type { Notice } from "@/game";

export const notifySupported = () => typeof window !== "undefined" && "Notification" in window;
export const notifyAllowed = () => notifySupported() && Notification.permission === "granted";

/** Ask the browser for permission. Must be called from a click. */
export async function askToNotify(): Promise<boolean> {
  if (!notifySupported()) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  return (await Notification.requestPermission()) === "granted";
}

export async function sendNotices(list: Notice[]) {
  if (!list.length || !notifyAllowed() || !document.hidden) return;
  // Phones (Android Chrome) only show notifications through a service worker.
  const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  for (const n of list) {
    const opts = { body: n.body, tag: n.tag, icon: "/icon-192.png", badge: "/icon-192.png" };
    try {
      if (reg) await reg.showNotification(n.title, opts);
      else new Notification(n.title, opts);
    } catch {
      // Not allowed here (some browsers refuse page notifications): nothing to do.
    }
  }
}
