import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Platform } from 'react-native';
import { API_BASE_URL } from '@env';

// API base URL configuration
const getApiUrl = () => {
  return API_BASE_URL || 'https://sharekhataserver.eventapply.in';
};

const API_URL = getApiUrl();

console.log('📡 Using API URL:', API_URL);

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastRoute, setLastRoute] = useState(null);

  // Initialize authentication on app load
  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      console.log('🔄 Initializing auth...');
      const token = await AsyncStorage.getItem('token');
      
      if (token) {
        console.log('✅ Token found, fetching user profile...');
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        await fetchUserProfile();
      } else {
        console.log('ℹ️ No token found');
      }
    } catch (error) {
      console.error('❌ Error initializing auth:', error.message);
      await clearAuthData();
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/profile`);
      setUser(response.data.user);
      
      const savedRoute = await AsyncStorage.getItem('lastRoute');
      if (savedRoute) {
        setLastRoute(savedRoute);
      }
      
      return response.data.user;
    } catch (error) {
      console.error('❌ Error fetching user profile:', error.message);
      await clearAuthData();
      throw error;
    }
  };

  const clearAuthData = async () => {
    try {
      await AsyncStorage.multiRemove(['token', 'lastRoute']);
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
      setLastRoute(null);
    } catch (error) {
      console.error('❌ Error clearing auth data:', error);
    }
  };

  const login = async (mobile, password) => {
    try {
      console.log('🔐 LOGIN - Attempting login...');
      console.log('📱 Mobile:', mobile);
      console.log('📡 API URL:', `${API_URL}/auth/login`);
      
      const response = await axios.post(`${API_URL}/auth/login`, { 
        mobile, 
        password 
      });
      
      const { token, user: userData } = response.data;
      
      if (!token || !userData) {
        throw new Error('Invalid response from server');
      }
      
      console.log('✅ Login successful');
      
      await AsyncStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(userData);
      
      return { success: true, user: userData };
    } catch (error) {
      console.error('❌ LOGIN - ERROR:', error.message);
      console.error('❌ Error details:', error.response?.data);
      
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          'Login failed. Please try again.';
      
      return { 
        success: false, 
        message: errorMessage
      };
    }
  };

  const register = async (name, mobile, password) => {
    try {
      console.log('📝 REGISTER - Attempting registration...');
      console.log('📱 Mobile:', mobile);
      console.log('📡 API URL:', `${API_URL}/auth/register`);
      
      const response = await axios.post(`${API_URL}/auth/register`, { 
        name, 
        mobile, 
        password 
      });
      
      const { token, user: userData } = response.data;
      
      if (!token || !userData) {
        throw new Error('Invalid response from server');
      }
      
      console.log('✅ Registration successful');
      
      await AsyncStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(userData);
      
      return { success: true, user: userData };
    } catch (error) {
      console.error('❌ REGISTER - ERROR:', error.message);
      console.error('❌ Error details:', error.response?.data);
      
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          'Registration failed. Please try again.';
      
      return { 
        success: false, 
        message: errorMessage
      };
    }
  };

  const logout = async () => {
    try {
      console.log('👋 Logging out...');
      await clearAuthData();
      console.log('✅ Logout successful');
    } catch (error) {
      console.error('❌ Error during logout:', error);
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  const saveRoute = async (route) => {
    try {
      if (route && route !== 'Login' && route !== 'Register') {
        await AsyncStorage.setItem('lastRoute', route);
        setLastRoute(route);
      }
    } catch (error) {
      console.error('❌ Error saving route:', error);
    }
  };

  const value = {
    user,
    loading,
    lastRoute,
    login,
    register,
    logout,
    updateUser,
    saveRoute,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};