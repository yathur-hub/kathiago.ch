/**
 * Marketing tracking parameters (UTM and Click IDs)
 * Captures from URL query params and persists in sessionStorage across navigation.
 */

export interface MarketingParams {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  gclid: string;
  fbclid: string;
}

const MARKETING_KEYS: (keyof MarketingParams)[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'fbclid'
];

export function getMarketingParams(): MarketingParams {
  const result: MarketingParams = {
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_content: '',
    utm_term: '',
    gclid: '',
    fbclid: ''
  };

  if (typeof window === 'undefined') {
    return result;
  }

  try {
    const urlParams = new URLSearchParams(window.location.search);

    MARKETING_KEYS.forEach((key) => {
      // 1. First priority: current URL
      const fromUrl = urlParams.get(key);
      if (fromUrl) {
        result[key] = fromUrl;
        sessionStorage.setItem(`iaf_${key}`, fromUrl);
        sessionStorage.setItem(`contact_${key}`, fromUrl);
        return;
      }

      // 2. Second priority: sessionStorage (already stored earlier in session)
      const fromSession = sessionStorage.getItem(`iaf_${key}`) || sessionStorage.getItem(`contact_${key}`);
      if (fromSession) {
        result[key] = fromSession;
      }
    });
  } catch (err) {
    console.warn('Could not access marketing parameters:', err);
  }

  return result;
}
