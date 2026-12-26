/**
 * Centralized Environment Configuration Module
 *
 * The API base URL comes from the VITE_API_BASE_URL build-time variable, set per
 * environment on Amplify Gen 3 with `aws amplifygen3 var set` (see notes/deployment-amplify.md).
 * Falls back to a local development default.
 * Vite convention: VITE_*
 */
interface AppConfig {
  appName: string;
  appEnv: 'development' | 'staging' | 'production';
  apiBaseUrl: string;
  enableDemoMode: boolean;
}

function resolveApiBaseUrl(): string {
  const configuredApiUrl = import.meta.env.VITE_API_BASE_URL;
  if (configuredApiUrl) {
    return configuredApiUrl.trim().replace(/\/+$/, '');
  }
  return 'http://localhost:8000';
}

function validateConfig(): AppConfig {
  const appName = import.meta.env.VITE_APP_NAME || 'InvoiceIndex';
  const appEnv = (import.meta.env.VITE_APP_ENV || 'development') as AppConfig['appEnv'];
  const apiBaseUrl = resolveApiBaseUrl();
  const enableDemoMode = import.meta.env.VITE_ENABLE_DEMO_MODE !== 'false';
  return {
    appName,
    appEnv,
    apiBaseUrl,
    enableDemoMode,
  };
}
export const config = validateConfig();
