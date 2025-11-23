import React, { useEffect } from 'react';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';

export const NavigationGuard = ({ children }) => {
  const navigation = useNavigation();
  const { isAuthenticated, logout } = useAuth();
  const currentRoute = useNavigationState(state => {
    const route = state?.routes[state.index];
    return route?.name;
  });

  useEffect(() => {
    // Override navigation.navigate to catch improper calls
    const originalNavigate = navigation.navigate;
    
    navigation.navigate = (...args) => {
      const [routeName, params] = args;
      
      // Intercept navigation to Login/Register from authenticated screens
      if ((routeName === 'Login' || routeName === 'Register') && isAuthenticated) {
        console.warn('⚠️ Attempted manual navigation to', routeName, 'while authenticated');
        console.warn('📍 Current route:', currentRoute);
        console.warn('🔄 This should be handled by logout() instead');
        
        // Instead of navigating, trigger logout
        console.log('🔐 Triggering logout instead...');
        logout();
        return;
      }
      
      // Intercept navigation to Dashboard from unauthenticated screens
      if ((routeName === 'Dashboard' || routeName === 'Profile' || routeName === 'Ledger' || routeName === 'PersonalExpense') && !isAuthenticated) {
        console.warn('⚠️ Attempted manual navigation to', routeName, 'while NOT authenticated');
        console.warn('📍 Current route:', currentRoute);
        console.warn('🔄 This should be handled by login() instead');
        return;
      }
      
      // Allow normal navigation
      return originalNavigate.apply(navigation, args);
    };
    
    // Cleanup
    return () => {
      navigation.navigate = originalNavigate;
    };
  }, [isAuthenticated, currentRoute]);

  return children;
};