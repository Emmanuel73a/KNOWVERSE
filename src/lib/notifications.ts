import type { Discovery, NotificationFrequency } from '../types';

export function isNotificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export function isEmbeddedFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationsSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';

  return new Promise((resolve) => {
    let settled = false;
    const finish = (perm: NotificationPermission | 'unsupported') => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(perm);
    };

    const timer = window.setTimeout(() => {
      finish(getNotificationPermission());
    }, 2500);

    try {
      const maybePromise = Notification.requestPermission((legacyResult) => {
        finish(legacyResult);
      });
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(
          (res) => finish(res),
          () => finish(getNotificationPermission())
        );
      }
    } catch {
      finish(getNotificationPermission());
    }
  });
}

export function showDiscoveryNotification(
  discovery: Discovery,
  isEveningReview = false
): boolean {
  if (!isNotificationsSupported() || Notification.permission !== 'granted') return false;

  const title = isEveningReview
    ? `Evening review: ${discovery.title}`
    : `Your mind has room for something new today.`;
  const body = isEveningReview
    ? `Revisit today's concept and complete your quick recall quiz.`
    : `Discover today's concept: ${discovery.title}.`;

  try {
    const notification = new Notification(title, {
      body,
      tag: isEveningReview ? 'knowverse-evening' : 'knowverse-daily',
    });
    notification.onclick = () => {
      window.focus();
      const targetUrl = `${window.location.origin}/?discovery=${encodeURIComponent(discovery.id)}`;
      window.history.replaceState({}, '', targetUrl);
      window.dispatchEvent(new CustomEvent('knowverse:open-discovery', { detail: discovery.id }));
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function shouldSendToday(frequency: NotificationFrequency): boolean {
  const day = new Date().getDay(); // 0 = Sun, 6 = Sat
  if (frequency === 'weekdays') return day >= 1 && day <= 5;
  if (frequency === 'weekends') return day === 0 || day === 6;
  return true;
}
