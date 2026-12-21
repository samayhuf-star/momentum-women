import { STARTUP_FAILURE_BODY, STARTUP_FAILURE_TITLE } from './lib/startupFallback';

function registerStartupFallback(error: unknown): void {
  const message = (error as { message?: string })?.message ?? String(error);
  console.log('[womentum] root load failed', message);
  try {
    // Loaded only after a root failure so a broken native import cannot take down the fallback path first.
    const React = require('react') as typeof import('react');
    const { AppRegistry, Text, View } = require('react-native') as typeof import('react-native');
    function StartupFallback() {
      return React.createElement(
        View,
        { style: { flex: 1, backgroundColor: '#FFF5F8', alignItems: 'center', justifyContent: 'center', padding: 24 } },
        React.createElement(Text, { style: { fontSize: 22, fontWeight: '700', color: '#1A1A1A', textAlign: 'center' } }, STARTUP_FAILURE_TITLE),
        React.createElement(Text, { style: { marginTop: 8, fontSize: 15, color: '#5C5560', textAlign: 'center' } }, STARTUP_FAILURE_BODY),
      );
    }
    AppRegistry.registerComponent('main', () => StartupFallback);
  } catch (fallbackError) {
    console.log('[womentum] startup fallback failed', (fallbackError as { message?: string })?.message);
  }
}

try {
  require('expo-router/entry');
} catch (error) {
  registerStartupFallback(error);
}
