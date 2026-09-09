/**
 * Central configuration for IAF-Eignungscheck & n8n Integration
 */

export const DEFAULT_N8N_WEBHOOK_URL = 'https://n8n.performanceboost.ch/webhook/kathiago-iaf-eignungstest';
export const N8N_WEBHOOK_TIMEOUT_MS = 12000; // 12 seconds timeout

export function getN8nWebhookUrl(): string {
  // 1. Allow runtime override via window (useful for GTM / testing)
  if (typeof window !== 'undefined' && (window as any).KATHIAGO_N8N_WEBHOOK_URL) {
    return (window as any).KATHIAGO_N8N_WEBHOOK_URL;
  }
  // 2. Allow environment variable configuration
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.PUBLIC_N8N_IAF_WEBHOOK_URL) {
    return import.meta.env.PUBLIC_N8N_IAF_WEBHOOK_URL;
  }
  // 3. Fallback to default production automation endpoint
  return DEFAULT_N8N_WEBHOOK_URL;
}
