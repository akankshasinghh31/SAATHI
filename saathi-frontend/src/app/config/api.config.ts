const isDevOrTestOrigin =
  typeof window !== 'undefined' &&
  ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    window.location.port === '4200') ||
  (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

export const API_BASE_URL = isDevOrTestOrigin ? 'http://localhost:5013/api' : '/api';
