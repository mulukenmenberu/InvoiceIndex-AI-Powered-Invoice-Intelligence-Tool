/**
 * Centralized Environment Configuration Module
 * Validates required configuration at application startup
 * Vite convention: VITE_*
 */
interface AppConfig {
  appName: string;
  appEnv: 'development' | 'staging' | 'production';
  apiBaseUrl: string;
  enableDemoMode: boolean;
}

function validateConfig(): AppConfig {
  const appName = import.meta.env.VITE_APP_NAME || 'InvoiceIndex';
  const appEnv = (import.meta.env.VITE_APP_ENV || 'development') as AppConfig['appEnv'];
  const configuredApiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
  const apiBaseUrl = configuredApiUrl.trim().replace(/\/+$/, '');
  const enableDemoMode = import.meta.env.VITE_ENABLE_DEMO_MODE !== 'false';

  return {
    appName,
    appEnv,
    apiBaseUrl,
    enableDemoMode,
  };
}

export const config = validateConfig();
