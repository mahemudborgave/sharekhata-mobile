import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Alert,
  Linking,
  Platform,
  RefreshControl
} from 'react-native';
import { Wallet, Plus, User, ArrowRight, IndianRupee, EllipsisVertical, X } from 'lucide-react-native';
import { useLedger } from '../contexts/LedgerContext';
import { useAuth } from '../contexts/AuthContext';
import Header from './Header';

const Dashboard = ({ navigation }) => {
  const { ledgers, personalExpenseSummary, loading, error, fetchLedgers } = useLedger();
  const { user } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    if (!hasFetchedRef.current) {
      fetchLedgers();
      hasFetchedRef.current = true;
    }
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchLedgers(true); // Force refresh, bypass cache
    } catch (err) {
      console.error('Error refreshing:', err);
      // Optionally show an error toast/alert here
    } finally {
      setRefreshing(false);
    }
  };

  const isRefreshing = loading && ledgers.length > 0;

  const calculateFrontendBalance = (transactions) => {
    if (!transactions || !Array.isArray(transactions)) {
      return 0;
    }

    let userPaid = 0;
    let userReceived = 0;

    transactions.forEach((transaction) => {
      const currentUserMobile = user?.mobile;
      const isCurrentUserSent = transaction.sentBy === currentUserMobile;
      const isCurrentUserReceived = transaction.receivedBy === currentUserMobile;

      if (isCurrentUserSent) {
        userPaid += transaction.amount;
      } else if (isCurrentUserReceived) {
        userReceived += transaction.amount;
      }
    });

    return userPaid - userReceived;
  };

  const formatBalance = (balance) => {
    if (balance === 0) return 'All settled';
    if (balance > 0) return `You will get Rs ${balance}`;
    return `You need to give Rs ${Math.abs(balance)}`;
  };

  const getBalanceColor = (balance) => {
    if (balance === 0) return '#4B5563';
    if (balance > 0) return '#059669';
    return '#DC2626';
  };

  const getAvatar = (userData) => {
    if (userData.avatar && userData.avatar.startsWith('http')) {
      return (
        <Image
          source={{ uri: userData.avatar }}
          style={styles.avatarImage}
        />
      );
    }

    return (
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarText}>
          {userData.avatar || userData.name.charAt(0).toUpperCase()}
        </Text>
      </View>
    );
  };

  if (loading && ledgers.length === 0 && !error) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* {isRefreshing && (
        <View style={styles.refreshBanner}>
          <Text style={styles.refreshText}>Updating...</Text>
        </View>
      )} */}

      <ScrollView
        style={styles.scrollView}
        // contentContainerStyle={styles.scrollContent}
        bounces={false}
        // contentOffset={{ x: 0, y: 0 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2563EB']} // Android
            tintColor="#2563EB" // iOS
            title="Pull to refresh"
            titleColor="#2563EB"
          />
        }
      >
        <View style={styles.headerSection}>
          <Header navigation={navigation} />

          <TouchableOpacity
            style={styles.personalExpenseCard}
            onPress={() => navigation.navigate('PersonalExpense')}
            activeOpacity={1}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <View style={styles.iconContainer}>
                  <Wallet color="#FFFFFF" size={24} />
                </View>
                <View>
                  <Text style={styles.cardTitle}>Personal Expenses</Text>
                  <Text style={styles.cardSubtitle}>Track your spending</Text>
                </View>
              </View>
              <ArrowRight color="#FFFFFF" size={20} />
            </View>

            <View style={styles.summaryGrid}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Today</Text>
                <Text style={styles.summaryValue}>₹{personalExpenseSummary.today}</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Yesterday</Text>
                <Text style={styles.summaryValue}>₹{personalExpenseSummary.yesterday}</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Week</Text>
                <Text style={styles.summaryValue}>₹{personalExpenseSummary.lastWeek}</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.friendsHeader}>
            <Text style={styles.friendsTitle}>Your Friends</Text>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => navigation.navigate('AddFriend')}
              >
                <Plus color="#2563EB" size={20} />
                <Text style={styles.addButtonText}>Add Friend</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Modal
            visible={dropdownOpen}
            transparent
            animationType="fade"
            onRequestClose={() => setDropdownOpen(false)}
          >
          </Modal>

          <View style={styles.balanceCard}>
            <View>
              <Text style={styles.balanceLabel}>Net Balance</Text>
              <View style={styles.balanceAmount}>
                <IndianRupee color="#FFFFFF" size={32} />
                <Text style={styles.balanceValue}>
                  {ledgers.reduce((acc, ledger) => {
                    const balance = ledger.transactions && ledger.transactions.length > 0
                      ? calculateFrontendBalance(ledger.transactions)
                      : ledger.balance;
                    return acc + balance;
                  }, 0)}
                </Text>
              </View>
            </View>

            <View style={styles.balanceActions}>
              <View style={styles.balanceButton}>
                <Text style={styles.balanceButtonText}>
                  You Get Rs{" "}
                  {ledgers.reduce((sum, ledger) => {
                    const balance = ledger.transactions && ledger.transactions.length > 0
                      ? calculateFrontendBalance(ledger.transactions)
                      : ledger.balance;
                    return balance > 0 ? sum + balance : sum;
                  }, 0)}
                </Text>
              </View>
              <View style={[styles.balanceButton, styles.balanceButtonRed]}>
                <Text style={[styles.balanceButtonText, styles.balanceButtonTextRed]}>
                  You Give Rs{" "}
                  {ledgers.reduce((sum, ledger) => {
                    const balance = ledger.transactions && ledger.transactions.length > 0
                      ? calculateFrontendBalance(ledger.transactions)
                      : ledger.balance;
                    return balance < 0 ? sum + Math.abs(balance) : sum;
                  }, 0)}
                </Text>
              </View>
            </View>
          </View>

          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {ledgers.length === 0 && !loading ? (
            <View style={styles.emptyState}>
              <User color="#D1D5DB" size={64} />
              <Text style={styles.emptyTitle}>No friends yet</Text>
              <Text style={styles.emptySubtitle}>Add a friend to start sharing expenses</Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => navigation.navigate('AddFriend')}
              >
                <Text style={styles.primaryButtonText}>Add Your First Friend</Text>
              </TouchableOpacity>
            </View>
          ) : (
            ledgers.map((ledger) => {
              const calculatedBalance = ledger.transactions && ledger.transactions.length > 0
                ? calculateFrontendBalance(ledger.transactions)
                : ledger.balance;

              return (
                <TouchableOpacity
                  key={ledger.id}
                  style={styles.ledgerCard}
                  onPress={() => navigation.navigate('Ledger', { id: ledger.id })}
                  activeOpacity={1}
                >
                  <View style={styles.ledgerHeader}>
                    <View style={styles.ledgerInfo}>
                      {getAvatar(ledger.friend)}
                      <View style={styles.ledgerDetails}>
                        <Text style={styles.ledgerName}>{ledger.friend.name}</Text>
                        <Text style={styles.ledgerMobile}>{ledger.friend.mobile}</Text>
                      </View>
                    </View>
                    <ArrowRight color="#9CA3AF" size={20} />
                  </View>

                  <View style={styles.ledgerFooter}>
                    <View style={styles.ledgerRow}>
                      <Text style={styles.ledgerLabel}>Balance</Text>
                      <Text style={[
                        styles.ledgerBalance,
                        { color: getBalanceColor(calculatedBalance) }
                      ]}>
                        {formatBalance(calculatedBalance)}
                      </Text>
                    </View>
                    <View style={styles.ledgerRow}>
                      <Text style={styles.ledgerLabel}>Transactions</Text>
                      <Text style={styles.ledgerCount}>{ledger.transactionCount || 0}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              ShareKhata - Split expenses with friends easily
            </Text>
            <TouchableOpacity onPress={() => Linking.openURL('https://drive.google.com/file/d/1k9SQoKd1uR6iWtdJlgjM7p0bYJgmbLL0/view?usp=sharing')}>
              <Text style={styles.linkText}>💡 See how to use Sharekhata</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => Linking.openURL('https://forms.gle/mWg7EUnTzexXm8Kp6')}>
              <Text style={styles.linkText}>Give Feedback</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#DBEAFE',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#4B5563',
  },
  refreshBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#2563EB',
    paddingVertical: 4,
    alignItems: 'center',
    zIndex: 1000,
  },
  refreshText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  scrollView: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
  },
  headerSection: {
    backgroundColor: '#111D6D',
    paddingBottom: 32,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    // borderWidth: 2,        // Add this temporarily
    // borderColor: 'red',
  },
  personalExpenseCard: {
    backgroundColor: '#60A5FA',
    margin: 20,
    marginTop: 0,
    padding: 20,
    borderRadius: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 8,
    marginRight: 12,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  cardSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 10,
  },
  summaryLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    marginBottom: 4,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    padding: 16,
  },
  friendsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  friendsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  addButtonText: {
    color: '#2563EB',
    fontWeight: '600',
    marginLeft: 4,
  },
  menuButton: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
    paddingRight: 16,
  },
  dropdownMenu: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 192,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  dropdownItemText: {
    color: '#374151',
  },
  disabledText: {
    opacity: 0.5,
  },
  balanceCard: {
    backgroundColor: '#2285ff97',
    padding: 24,
    borderRadius: 16,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
  },
  balanceAmount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceValue: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  balanceActions: {
    gap: 4,
  },
  balanceButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    paddingVertical: 8,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  balanceButtonRed: {
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  balanceButtonText: {
    color: '#059669',
    fontWeight: 'bold',
    fontSize: 14,
  },
  balanceButtonTextRed: {
    color: '#EF4444',
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  errorText: {
    color: '#B91C1C',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    color: '#6B7280',
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  ledgerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 16,
  },
  ledgerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ledgerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1f75ffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  ledgerDetails: {
    marginLeft: 12,
  },
  ledgerName: {
    fontWeight: '600',
    color: '#111827',
  },
  ledgerMobile: {
    fontSize: 14,
    color: '#6B7280',
  },
  ledgerFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  ledgerLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  ledgerBalance: {
    fontWeight: '600',
  },
  ledgerCount: {
    fontSize: 14,
    color: '#6B7280',
  },
  footer: {
    alignItems: 'center',
    marginTop: 48,
  },
  footerText: {
    color: '#9CA3AF',
    fontSize: 14,
    marginBottom: 8,
  },
  linkText: {
    color: '#B45309',
    fontSize: 16,
    textDecorationLine: 'underline',
    marginVertical: 4,
  },
});

export default Dashboard;