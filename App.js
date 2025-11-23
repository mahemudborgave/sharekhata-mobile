import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { AuthProvider } from './src/contexts/AuthContext';
import { LedgerProvider } from './src/contexts/LedgerContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <AuthProvider>
      <LedgerProvider>
        <StatusBar style="auto" />
        <AppNavigator />
      </LedgerProvider>
    </AuthProvider>
  );
}