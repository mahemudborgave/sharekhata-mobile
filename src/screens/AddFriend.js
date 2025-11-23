import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { ArrowLeft, Smartphone, User, Check } from 'lucide-react-native';
import axios from 'axios';
// import { API_BASE_URL } from '@env';
const API_BASE_URL= "https://sharekhataserver.eventapply.in";

// Get API base URL from environment
// const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000';

const AddFriend = ({ navigation }) => {
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [friendData, setFriendData] = useState(null);

  const handleSubmit = async () => {
    setError('');
    setSuccess(false);
    setFriendData(null);

    console.log('🔄 ADDING FRIEND - START');
    console.log('📱 Friend Mobile:', mobile);

    if (!mobile) {
      console.log('❌ Missing mobile number');
      setError('Please enter a mobile number');
      return;
    }

    if (mobile.length !== 10 || !/^[6-9]\d{9}$/.test(mobile)) {
      console.log('❌ Invalid mobile format:', mobile);
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    setLoading(true);

    try {
      const requestData = { mobile };
      console.log('📡 API URL:', `${API_BASE_URL}/auth/add-friend`);
      console.log('📦 Request data:', requestData);

      const response = await axios.post(`${API_BASE_URL}/auth/add-friend`, requestData);

      console.log('✅ ADD FRIEND RESPONSE:', response.data);
      console.log('👤 Friend data:', response.data.friend);
      console.log('📋 Ledger ID:', response.data.ledgerId);

      setFriendData(response.data.friend);
      setSuccess(true);

      // Auto-navigate after 2 seconds
      setTimeout(() => {
        console.log('🔄 Auto-navigating to ledger:', response.data.ledgerId);
        navigation.navigate('Ledger', {
          id: response.data.ledgerId,
          ledgerId: response.data.ledgerId // Backup parameter
        });
      }, 2000);

      console.log('✅ ADDING FRIEND - COMPLETE');
    } catch (error) {
      console.error('❌ ADDING FRIEND - ERROR:', error);
      console.error('❌ Error response:', error.response?.data);
      setError(error.response?.data?.message || 'Failed to add friend');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <ArrowLeft size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add Friend</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <View style={styles.contentContainer}>
          <View style={styles.card}>
            {/* Icon and Title */}
            <View style={styles.iconContainer}>
              <View style={styles.iconCircle}>
                <User size={32} color="#2563EB" />
              </View>
              <Text style={styles.cardTitle}>Add a Friend</Text>
              <Text style={styles.cardSubtitle}>
                Enter your friend's mobile number to start sharing expenses
              </Text>
            </View>

            {/* Error Message */}
            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Success Message */}
            {success && friendData && (
              <View style={styles.successContainer}>
                <View style={styles.successContent}>
                  <Check size={20} color="#16A34A" />
                  <Text style={styles.successText}>
                    Friend added successfully! Redirecting to ledger...
                  </Text>
                </View>
              </View>
            )}

            {/* Input Form */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Friend's Mobile Number</Text>
              <View style={styles.inputContainer}>
                <Smartphone size={20} color="#9CA3AF" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={mobile}
                  onChangeText={setMobile}
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  maxLength={10}
                  editable={!loading && !success}
                />
              </View>
              <Text style={styles.helperText}>
                Only registered users can be added as friends
              </Text>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitButton, (loading || success) && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading || success}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {success ? 'Friend Added!' : 'Add Friend'}
                </Text>
              )}
            </TouchableOpacity>

            {/* Friend Data Display */}
            {friendData && (
              <View style={styles.friendDataContainer}>
                <View style={styles.friendDataContent}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>
                      {friendData.avatar || friendData.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.friendInfo}>
                    <Text style={styles.friendName}>{friendData.name}</Text>
                    <Text style={styles.friendMobile}>{friendData.mobile}</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Back to Dashboard Link */}
            <TouchableOpacity onPress={handleBack} style={styles.backLinkContainer}>
              <Text style={styles.backLinkText}>Back to Dashboard</Text>
            </TouchableOpacity>
          </View>

          {/* Info Section */}
          <View style={styles.infoSection}>
            <Text style={styles.infoTitle}>How it works</Text>
            <View style={styles.infoList}>
              <Text style={styles.infoItem}>• Enter your friend's mobile number</Text>
              <Text style={styles.infoItem}>• If they're registered, they'll be added as a friend</Text>
              <Text style={styles.infoItem}>• A shared ledger will be created automatically</Text>
              <Text style={styles.infoItem}>• Start tracking expenses together!</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerSpacer: {
    width: 40,
  },
  contentContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  errorContainer: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
  },
  successContainer: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  successContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  successText: {
    color: '#16A34A',
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: '#111827',
  },
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  friendDataContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  friendDataContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  friendMobile: {
    fontSize: 14,
    color: '#6B7280',
  },
  backLinkContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  backLinkText: {
    color: '#6B7280',
    fontSize: 14,
  },
  infoSection: {
    marginTop: 24,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 16,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E3A8A',
    marginBottom: 8,
  },
  infoList: {
    gap: 4,
  },
  infoItem: {
    fontSize: 14,
    color: '#1E40AF',
    marginBottom: 4,
  },
});

export default AddFriend;