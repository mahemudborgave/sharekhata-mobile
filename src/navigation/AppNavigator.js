import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, Text } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

// Import screens
import Login from '../screens/Login';
import Register from '../screens/Register';
import Header from '../screens/Header';
import Profile from '../screens/Profile';
import Dashboard from '../screens/Dashboard';
import Ledger from '../screens/Ledger';
import PersonalExpense from '../screens/PersonalExpense';
import AddFriend from '../screens/AddFriend';
import ScreenWrapper from '../components/ScreenWrapper';

const Stack = createNativeStackNavigator();

const LoadingScreen = () => (
  <View style={{ flex: 1, backgroundColor: '#f9fafb', justifyContent: 'center', alignItems: 'center' }}>
    <ActivityIndicator size="large" color="#2563eb" />
    <Text style={{ marginTop: 16, color: '#6b7280' }}>Loading...</Text>
  </View>
);

const AppNavigator = () => {
  const { user, loading } = useAuth();

  // Add navigation state logging
  const onNavigationStateChange = (state) => {
    const route = state?.routes[state.index];
    console.log('📍 Current Route:', route?.name);
  };

  // Handle unhandled navigation actions
  const onUnhandledAction = (action) => {
    console.error('❌ Unhandled Navigation Action:', action);
    console.error('📍 Action Type:', action.type);
    console.error('📍 Payload:', JSON.stringify(action.payload, null, 2));
    console.error('📍 User authenticated:', !!user);
    
    // Log stack trace to find source
    console.error('📍 Stack trace:', new Error().stack);
    
    // Provide helpful message
    if (action.payload?.name === 'Login' && user) {
      console.error('💡 Hint: You\'re trying to navigate to Login while authenticated. Use logout() instead.');
    } else if (action.payload?.name === 'Dashboard' && !user) {
      console.error('💡 Hint: You\'re trying to navigate to Dashboard while NOT authenticated. Use login() instead.');
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer
      onStateChange={onNavigationStateChange}
      onUnhandledAction={onUnhandledAction}
      onReady={() => console.log('🚀 Navigation Ready - User:', user ? user.name : 'Not authenticated')}
    >
      <ScreenWrapper>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
          }}
          initialRouteName={user ? 'Dashboard' : 'Login'}
        >
          {!user ? (
            // Auth Stack - Only shown when NOT logged in
            <>
              <Stack.Screen name="Login" component={Login} />
              <Stack.Screen name="Register" component={Register} />
            </>
          ) : (
            // Main App Stack - Only shown when logged in
            <>
              <Stack.Screen name="Dashboard" component={Dashboard} />
              <Stack.Screen name="Profile" component={Profile} />
              <Stack.Screen name="AddFriend" component={AddFriend} />
              <Stack.Screen name="Ledger" component={Ledger} />
              <Stack.Screen name="PersonalExpense" component={PersonalExpense} />
              <Stack.Screen name="Header" component={Header} />
            </>
          )}
        </Stack.Navigator>
      </ScreenWrapper>
    </NavigationContainer>
  );
};

export default AppNavigator;