/**
 * Single-origin / Offline Desktop environment configuration for GeneralCashier inside cashier platform.
 * All API calls stay on the same origin (/api/v1) served by Platform.Api.
 */
export const environment = {
  production: true,
  apiBaseUrl: '/api/v1',
  backendUrl: '',
  timeZone: 'Africa/Cairo',
  inactivityTimeoutMs: 600000
};
