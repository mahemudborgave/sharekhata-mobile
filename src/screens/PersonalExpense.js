import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import {
  Plus,
  X,
  Edit2,
  Trash2,
  TrendingDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ArrowLeft,
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext'; // ADDED
// import { API_BASE_URL } from '@env';
const API_BASE_URL= "https://sharekhataserver.eventapply.in";

console.log('📡 PersonalExpense API URL:', API_BASE_URL);

const categories = [
  { value: 'food', label: '🍔 Food', emoji: '🍔', name: 'Food', color: '#FED7AA' },
  { value: 'transport', label: '🚗 Transport', emoji: '🚗', name: 'Transport', color: '#BFDBFE' },
  { value: 'shopping', label: '🛍️ Shopping', emoji: '🛍️', name: 'Shopping', color: '#FBCFE8' },
  { value: 'bills', label: '💡 Bills', emoji: '💡', name: 'Bills', color: '#FEF08A' },
  { value: 'entertainment', label: '🎬 Fun', emoji: '🎬', name: 'Fun', color: '#DDD6FE' },
  { value: 'health', label: '🏥 Health', emoji: '🏥', name: 'Health', color: '#FECACA' },
  { value: 'education', label: '📚 Education', emoji: '📚', name: 'Education', color: '#BBF7D0' },
  { value: 'other', label: '📦 Other', emoji: '📦', name: 'Other', color: '#E5E7EB' },
];

const PersonalExpense = ({ navigation }) => {
  const { user, isAuthenticated, logout } = useAuth(); // ADDED: Get user and logout from auth context

  const [summary, setSummary] = useState({
    today: 0,
    yesterday: 0,
    lastWeek: 0,
    lastMonth: 0,
  });

  const [transactions, setTransactions] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showDayDetailsModal, setShowDayDetailsModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedDateTransactions, setSelectedDateTransactions] = useState([]);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [calendarData, setCalendarData] = useState({});

  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    category: 'other',
    transactionType: 'expense',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    // UPDATED: Only fetch if user is authenticated
    if (isAuthenticated) {
      fetchData();
    } else {
      console.log('⚠️ User not authenticated');
      // Don't navigate - just let the auth state handle it
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (showCalendarModal && isAuthenticated) {
      fetchCalendarData();
    }
  }, [showCalendarModal, currentMonth, isAuthenticated]);

  // UPDATED: Use AsyncStorage directly since auth context manages the token
  const getToken = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      console.log('📱 Retrieved token:', token ? 'Token exists' : 'No token found');

      if (!token) {
        console.log('⚠️ No token found, logging out');
        // Don't navigate manually - just logout and let auth state handle navigation
        await logout();
      }

      return token;
    } catch (error) {
      console.error('❌ Error getting token:', error);
      return null;
    }
  };

  const fetchData = async () => {
    try {
      console.log('🔄 Fetching personal expenses data...');
      const token = await getToken();

      if (!token) {
        console.error('❌ No token available');
        return;
      }

      console.log('📡 Making API calls with token');
      const [summaryRes, transactionsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/personal-expense/summary`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_BASE_URL}/personal-expense/transactions?limit=100`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      console.log('✅ Personal expense data fetched successfully');
      setSummary(summaryRes.data.summary);
      setTransactions(transactionsRes.data.transactions);
      setLoading(false);
    } catch (error) {
      console.error('❌ Error fetching data:', error.response?.status, error.response?.data);

      if (error.response?.status === 401) {
        console.log('🔐 Unauthorized - logging out');
        // Don't navigate manually - just logout and let auth state handle navigation
        await logout();
      } else {
        Alert.alert('Error', 'Failed to load expenses');
      }
      setLoading(false);
    }
  };

  const fetchCalendarData = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      const response = await axios.get(`${API_BASE_URL}/personal-expense/transactions?limit=1000`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const grouped = {};
      response.data.transactions.forEach((transaction) => {
        const date = new Date(transaction.date).toDateString();
        if (!grouped[date]) {
          grouped[date] = {
            total: 0,
            count: 0,
            transactions: [],
          };
        }
        grouped[date].total += transaction.amount;
        grouped[date].count += 1;
        grouped[date].transactions.push(transaction);
      });

      setCalendarData(grouped);
    } catch (error) {
      console.error('❌ Error fetching calendar data:', error);

      if (error.response?.status === 401) {
        console.log('🔐 Unauthorized - logging out');
        await logout();
      } else {
        Alert.alert('Error', 'Failed to load calendar data');
      }
    }
  };

  const handleDateClick = (date) => {
    const dateString = date.toDateString();
    const dayData = calendarData[dateString];

    if (dayData) {
      setSelectedDate(date);
      setSelectedDateTransactions(dayData.transactions);
      setShowDayDetailsModal(true);
    } else {
      Alert.alert('Info', 'No transactions on this day');
    }
  };

  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const changeMonth = (offset) => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset, 1));
  };

  const handleAddTransaction = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      console.log('➕ Adding transaction:', formData);
      await axios.post(`${API_BASE_URL}/personal-expense/add`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log('✅ Transaction added successfully');
      Alert.alert('Success', 'Expense added successfully');
      setShowAddModal(false);
      resetForm();
      fetchData();
      if (showCalendarModal) fetchCalendarData();
    } catch (error) {
      console.error('❌ Error adding transaction:', error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Failed to add expense');
    }
  };

  const handleEditClick = (transaction) => {
    setEditingTransaction(transaction);
    setFormData({
      amount: transaction.amount.toString(),
      description: transaction.description,
      category: transaction.category,
      transactionType: transaction.transactionType || 'expense',
      date: new Date(transaction.date).toISOString().split('T')[0],
    });
    setShowEditModal(true);
  };

  const handleUpdateTransaction = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      console.log('✏️ Updating transaction:', editingTransaction._id);
      await axios.put(`${API_BASE_URL}/personal-expense/${editingTransaction._id}`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log('✅ Transaction updated successfully');
      Alert.alert('Success', 'Expense updated successfully');
      setShowEditModal(false);
      setEditingTransaction(null);
      resetForm();
      fetchData();
      if (showCalendarModal) fetchCalendarData();
    } catch (error) {
      console.error('❌ Error updating transaction:', error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update expense');
    }
  };

  const handleDeleteTransaction = async (id) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await getToken();
              if (!token) return;

              console.log('🗑️ Deleting transaction:', id);
              await axios.delete(`${API_BASE_URL}/personal-expense/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
              });

              console.log('✅ Transaction deleted successfully');
              Alert.alert('Success', 'Expense deleted successfully');
              fetchData();
              if (showCalendarModal) fetchCalendarData();
              if (showDayDetailsModal) {
                setSelectedDateTransactions((prev) => prev.filter((t) => t._id !== id));
              }
            } catch (error) {
              console.error('❌ Error deleting transaction:', error.response?.data);
              Alert.alert('Error', error.response?.data?.message || 'Failed to delete expense');
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      amount: '',
      description: '',
      category: 'other',
      transactionType: 'expense',
      date: new Date().toISOString().split('T')[0],
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  };

  const getCategoryInfo = (category) => {
    return categories.find((c) => c.value === category) || categories[categories.length - 1];
  };

  const groupTransactionsByDate = (transactions) => {
    const grouped = {};
    transactions.forEach((transaction) => {
      const date = new Date(transaction.date).toDateString();
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(transaction);
    });
    return grouped;
  };

  const groupedTransactions = groupTransactionsByDate(transactions);

  // ADDED: Show loading while auth is initializing
  if (!isAuthenticated) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Checking authentication...</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading expenses...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackButton}>
              <ArrowLeft color="#ebf3ffff" size={24} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Personal Expenses</Text>
              <Text style={styles.headerSubtitle}>Track your spending habits</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setShowCalendarModal(true)}
            style={styles.calendarButton}
          >
            <CalendarDays size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Today</Text>
              <Text style={styles.summaryValue}>{formatCurrency(summary.today)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Yesterday</Text>
              <Text style={styles.summaryValue}>{formatCurrency(summary.yesterday)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Last 7 Days</Text>
              <Text style={styles.summaryValue}>{formatCurrency(summary.lastWeek)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Last 30 Days</Text>
              <Text style={styles.summaryValue}>{formatCurrency(summary.lastMonth)}</Text>
            </View>
          </View>
        </View>

        {/* Transactions List */}
        <View style={styles.transactionsContainer}>
          <View style={styles.transactionsHeader}>
            <Text style={styles.transactionsTitle}>Recent Transactions</Text>
            <Text style={styles.transactionsCount}>{transactions.length} total</Text>
          </View>

          {transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <TrendingDown size={48} color="#D1D5DB" />
              <Text style={styles.emptyStateText}>No transactions yet</Text>
              <Text style={styles.emptyStateSubtext}>Start tracking your expenses</Text>
            </View>
          ) : (
            <View style={styles.transactionsList}>
              {Object.entries(groupedTransactions).map(([date, dayTransactions], dateIndex) => {
                const dayTotal = dayTransactions.reduce((sum, t) => sum + t.amount, 0);

                return (
                  <View key={date} style={styles.dateGroup}>
                    <View style={styles.dateHeader}>
                      <View style={styles.dateHeaderLeft}>
                        <Calendar size={16} color="#6B7280" />
                        <Text style={styles.dateText}>{formatDate(date)}</Text>
                        <Text style={styles.dateCount}>
                          ({dayTransactions.length} transaction{dayTransactions.length > 1 ? 's' : ''})
                        </Text>
                      </View>
                      <Text style={styles.dateTotalAmount}>{formatCurrency(dayTotal)}</Text>
                    </View>

                    {dayTransactions.map((transaction) => {
                      const categoryInfo = getCategoryInfo(transaction.category);
                      return (
                        <View key={transaction._id} style={styles.transactionCard}>
                          <View style={styles.transactionContent}>
                            <View
                              style={[
                                styles.categoryIcon,
                                { backgroundColor: categoryInfo.color },
                              ]}
                            >
                              <Text style={styles.categoryEmoji}>{categoryInfo.emoji}</Text>
                            </View>
                            <View style={styles.transactionDetails}>
                              <View style={styles.transactionRow}>
                                <Text style={styles.transactionDescription}>
                                  {transaction.description}
                                </Text>
                                <Text style={styles.transactionAmount}>
                                  {formatCurrency(transaction.amount)}
                                </Text>
                              </View>
                              <View style={styles.transactionActions}>
                                <TouchableOpacity
                                  onPress={() => handleEditClick(transaction)}
                                  style={styles.actionButton}
                                >
                                  <Edit2 size={16} color="#9CA3AF" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                  onPress={() => handleDeleteTransaction(transaction._id)}
                                  style={styles.actionButton}
                                >
                                  <Trash2 size={16} color="#9CA3AF" />
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add Button */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setShowAddModal(true)}
      >
        <Plus size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <Modal
        visible={showAddModal || showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowAddModal(false);
          setShowEditModal(false);
          resetForm();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {showEditModal ? 'Edit Expense' : 'Add Expense'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setShowAddModal(false);
                  setShowEditModal(false);
                  resetForm();
                }}
              >
                <X size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Amount (₹)</Text>
                <TextInput
                  style={styles.formInput}
                  value={formData.amount}
                  onChangeText={(text) => setFormData({ ...formData, amount: text })}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Description</Text>
                <TextInput
                  style={styles.formInput}
                  value={formData.description}
                  onChangeText={(text) => setFormData({ ...formData, description: text })}
                  placeholder="What did you spend on?"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Category</Text>
                <View style={styles.categoryGrid}>
                  {categories.map((cat) => (
                    <TouchableOpacity
                      key={cat.value}
                      onPress={() => setFormData({ ...formData, category: cat.value })}
                      style={[
                        styles.categoryButton,
                        formData.category === cat.value && styles.categoryButtonActive,
                      ]}
                    >
                      <Text style={styles.categoryButtonEmoji}>{cat.emoji}</Text>
                      <Text style={styles.categoryButtonText}>{cat.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity
                style={styles.submitButton}
                onPress={showEditModal ? handleUpdateTransaction : handleAddTransaction}
              >
                <Text style={styles.submitButtonText}>
                  {showEditModal ? 'Update Expense' : 'Add Expense'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  header: {
    backgroundColor: '#1E3A8A',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 24,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goBackButton: {
    paddingRight: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#BFDBFE',
  },
  calendarButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 12,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 80,
  },
  summaryContainer: {
    paddingHorizontal: 16,
    marginTop: 20,      // move upwards
    marginBottom: 20,
    // zIndex: 99,          // bring it above other components
    position: 'relative' // REQUIRED for zIndex to work
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    // zIndex: 99,
    // gap: 4,
  },
  summaryCard: {
    width: '47%',       // FIXED: allows space for margins
    padding: 10,
    // zIndex: 99,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginRight: 8,     // horizontal spacing
    marginBottom: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },

  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  transactionsContainer: {
    paddingHorizontal: 16,
  },
  transactionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  transactionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  transactionsCount: {
    fontSize: 14,
    color: '#6B7280',
  },
  emptyState: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  transactionsList: {
    gap: 16,
  },
  dateGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  dateHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  dateCount: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  dateTotalAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#DC2626',
  },
  transactionCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  transactionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryEmoji: {
    fontSize: 20,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    flex: 1,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6B7280',
  },
  transactionActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  addButton: {
    position: 'absolute',
    bottom: 50,
    left: '50%',        // move to middle
    transform: [{ translateX: -35 }],
    backgroundColor: '#2563EB',
    width: 85,
    height: 65,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#bbbbbbff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    width: '22%',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  categoryButtonActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  categoryButtonEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  categoryButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  submitButton: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PersonalExpense;