/**
 * Safe dataLayer tracking utility for IAF-Eignungscheck
 * Strictly prevents pushing any PII (names, emails, phones) to dataLayer
 */

export function trackIafEvent(eventName: string, eventData: Record<string, any> = {}) {
  if (typeof window === 'undefined') return;

  try {
    // Ensure window.dataLayer exists
    (window as any).dataLayer = (window as any).dataLayer || [];

    // Filter out any accidental PII fields
    const safeData: Record<string, any> = {
      event: eventName,
      timestamp: new Date().toISOString()
    };

    const forbiddenFields = [
      'first_name',
      'last_name',
      'name',
      'email',
      'phone',
      'message',
      '_gotcha'
    ];

    Object.keys(eventData).forEach((key) => {
      if (!forbiddenFields.includes(key.toLowerCase())) {
        safeData[key] = eventData[key];
      }
    });

    (window as any).dataLayer.push(safeData);

    // Also dispatch a custom DOM event for external listeners
    window.dispatchEvent(
      new CustomEvent('kathiago_tracking', {
        detail: safeData
      })
    );
  } catch (err) {
    console.warn('IAF Tracking push failed:', err);
  }
}
