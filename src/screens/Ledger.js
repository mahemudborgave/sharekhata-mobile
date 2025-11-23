import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  Linking,
  Platform,
  Share
} from 'react-native';
import {
  ArrowLeft,
  Plus,
  Minus,
  IndianRupee,
  Calendar,
  Clock,
  Download,
  Copy,
  MessageSquare,
  Share2,
  Check,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  MessageCircleHeart
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { useLedger } from '../contexts/LedgerContext';
import axios from 'axios';
import io from 'socket.io-client';
import toast from '../utils/toast';
// import { API_BASE_URL } from '@env';
const API_BASE_URL= "https://sharekhataserver.eventapply.in";
import AnimatedShareSection from '../components/AnimatedShareSection';

// const API_BASE_URL = 'http://localhost:5000'; // Update with your API URL

const Ledger = ({ route, navigation }) => {
  const { id, ledgerId: paramLedgerId } = route.params || {};
  const ledgerId = id || paramLedgerId;
  const [ledger, setLedger] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAmountModal, setShowAmountModal] = useState(false);
  const [transactionType, setTransactionType] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showShareSection, setShowShareSection] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const { user } = useAuth();
  const { refreshAfterTransaction } = useLedger();
  const socketRef = useRef(null);

  useEffect(() => {
    fetchLedger();
    setupSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [ledgerId]);

  const setupSocket = () => {
    socketRef.current = io(API_BASE_URL);
    socketRef.current.emit('join-ledger', ledgerId);

    socketRef.current.on('ledger-updated', (updatedLedger) => {
      setLedger(updatedLedger);
      refreshAfterTransaction();
    });
  };

  const fetchLedger = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/ledger/${ledgerId}`);
      setLedger(response.data.ledger);
    } catch (error) {
      console.error('Failed to load ledger:', error);
      setError('Failed to load ledger');
      Alert.alert('Error', 'Failed to load ledger');
    } finally {
      setLoading(false);
    }
  };

  const openTransactionModal = (type, transaction = null) => {
    if (transaction) {
      setIsEditMode(true);
      setEditingTransaction(transaction);
      setTransactionType(transaction.type);
      setAmount(transaction.amount.toString());
      setDescription(transaction.description || '');
    } else {
      setIsEditMode(false);
      setEditingTransaction(null);
      setTransactionType(type);
      setAmount('');
      setDescription('');
    }
    setShowAmountModal(true);
  };

  const closeTransactionModal = () => {
    setShowAmountModal(false);
    setTransactionType('');
    setAmount('');
    setDescription('');
    setIsEditMode(false);
    setEditingTransaction(null);
  };

  const handleTransactionSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setSubmitting(true);

    try {
      if (isEditMode && editingTransaction) {
        await axios.put(
          `${API_BASE_URL}/ledger/${ledgerId}/transaction/${editingTransaction.id}`,
          {
            amount: parseFloat(amount),
            description: description.trim()
          }
        );
        Alert.alert('Success', 'Transaction updated successfully');
      } else {
        const endpoint = transactionType === 'added' ? 'add' : 'receive';
        await axios.post(`${API_BASE_URL}/ledger/${ledgerId}/${endpoint}`, {
          amount: parseFloat(amount),
          description: description.trim()
        });
        Alert.alert('Success', 'Transaction added successfully');
      }

      refreshAfterTransaction();
      closeTransactionModal();
    } catch (error) {
      console.error('Transaction error:', error);
      Alert.alert('Error', isEditMode ? 'Failed to update transaction' : 'Failed to add transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTransaction = async (transactionId) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await axios.delete(`${API_BASE_URL}/ledger/${ledgerId}/transaction/${transactionId}`);
              Alert.alert('Success', 'Transaction deleted successfully');
              refreshAfterTransaction();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete transaction');
            }
          }
        }
      ]
    );
  };

  const calculateFrontendBalance = (transactions) => {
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
    if (balance > 0) return '#059646ff';
    return '#f83030ff';
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return 'Today';
    if (diffDays === 2) return 'Yesterday';

    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const generateShareText = () => {
    if (!ledger) return '';

    const balance = calculateFrontendBalance(ledger.transactions);
    let balanceText = '';
    if (balance === 0) {
      balanceText = 'All settled ✅';
    } else if (balance > 0) {
      balanceText = `You need to give me Rs ${balance}`;
    } else {
      balanceText = `I need to give you Rs ${Math.abs(balance)}`;
    }

    let shareText = `SHAREKHATA REPORT\n══════════════\n${balanceText}\n\n`;

    if (ledger.transactions.length > 0) {
      shareText += `TRANSACTIONS (${ledger.transactions.length})\n────────────\n`;
      const totalTransactions = ledger.transactions.length;
      const start = Math.max(totalTransactions - 5, 0);

      for (let i = totalTransactions; i > start; i--) {
        const transaction = ledger.transactions[totalTransactions - i];
        const isCurrentUserSent = transaction.sentBy === user.mobile;
        const typeText = isCurrentUserSent ? `Paid` : `Received`;
        const date = new Date(transaction.timestamp).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short'
        });
        shareText += `${i}. ${typeText} ₹${transaction.amount} - ${date}\n`;
        if (transaction.description) {
          shareText += `  ${transaction.description}\n`;
        }
      }
    }

    shareText += `\n💡 Track complete history\nVisit: https://sharekhata.live/ledger/${ledgerId}`;
    return shareText;
  };

  const handleShare = async (method) => {
    const shareText = generateShareText();

    if (method === 'copy') {
      // Copy to clipboard
      // Alert.alert('Copied', 'Report copied to clipboard');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else if (method === 'sms') {
      Linking.openURL(`sms:${ledger.friend.mobile}?body=${encodeURIComponent(shareText)}`);
    } else if (method === 'whatsapp') {
      const cleanMobile = ledger.friend.mobile.replace(/\D/g, '');
      const whatsappNumber = cleanMobile.startsWith('91') ? cleanMobile : `91${cleanMobile}`;
      Linking.openURL(`whatsapp://send?phone=${whatsappNumber}&text=${encodeURIComponent(shareText)}`);
    } else {
      Share.share({ message: shareText });
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading ledger...</Text>
      </View>
    );
  }

  if (error || !ledger) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error || 'Ledger not found'}</Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.primaryButtonText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const balance = calculateFrontendBalance(ledger.transactions);
  const youPaid = ledger.transactions
    .filter(t => t.sentBy === user?.mobile)
    .reduce((sum, t) => sum + t.amount, 0);
  const youReceived = ledger.transactions
    .filter(t => t.receivedBy === user?.mobile)
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 10 }}>
            <ArrowLeft color="#4B5563" size={20}/>
          </TouchableOpacity>
          <View style={styles.friendInfo}>
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {ledger.friend.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.friendName}>{ledger.friend.name}</Text>
              <Text style={styles.friendMobile}>{ledger.friend.mobile}</Text>
            </View>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          {/* Share Section */}
          <View>
            <AnimatedShareSection handleShare={handleShare} copied={copied} />
          </View>

          {/* Balance Card */}
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Current Balance</Text>
            <Text style={[styles.balanceAmount, { color: getBalanceColor(balance) }]}>
              {formatBalance(balance)}
            </Text>
            <Text style={styles.lastUpdated}>
              Last updated: {formatDate(ledger.lastUpdated)}
            </Text>
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                💡 <Text style={styles.boldText}>How it works:</Text> Green means you get money, red means you need to give money
              </Text>
            </View>
          </View>

          {/* Summary */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryItem}>
              <View style={styles.summaryAmountContainer}>
                <IndianRupee color="#f83030ff" size={20} />
                <Text style={[styles.summaryAmount, { color: '#f83030ff' }]}>
                  {youPaid.toFixed(2)}
                </Text>
              </View>
              <Text style={styles.summaryLabel}>You Paid</Text>
            </View>
            <View style={styles.summaryItem}>
              <View style={styles.summaryAmountContainer}>
                <IndianRupee color="#059646ff" size={20} />
                <Text style={[styles.summaryAmount, { color: '#059646ff' }]}>
                  {youReceived.toFixed(2)}
                </Text>
              </View>
              <Text style={styles.summaryLabel}>You Received</Text>
            </View>
          </View>

          {/* Transaction Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.actionButtonRed]}
              onPress={() => openTransactionModal('added')}
            >
              <Minus color="#FFFFFF" size={20} />
              <Text style={styles.actionButtonText}>I Paid</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.actionButtonGreen]}
              onPress={() => openTransactionModal('received')}
            >
              <Plus color="#FFFFFF" size={20} />
              <Text style={styles.actionButtonText}>I Received</Text>
            </TouchableOpacity>
          </View>

          {/* Transactions List */}
          <View style={styles.transactionsSection}>
            <View style={styles.transactionsHeader}>
              <Text style={styles.transactionsTitle}>
                Transactions <Text style={styles.transactionsCount}>({ledger.transactions.length})</Text>
              </Text>
              {/* <TouchableOpacity style={styles.exportButton}>
                <Download color="#2563EB" size={16} />
                <Text style={styles.exportButtonText}>Export PDF</Text>
              </TouchableOpacity> */}
            </View>

            {ledger.transactions.length === 0 ? (
              <View style={styles.emptyTransactions}>
                <IndianRupee color="#D1D5DB" size={48} />
                <Text style={styles.emptyText}>No transactions yet</Text>
                <Text style={styles.emptySubtext}>Start by adding your first expense</Text>
              </View>
            ) : (
              ledger.transactions.map((transaction, index) => {
                const transactionNumber = ledger.transactions.length - index;
                const isCurrentUserSent = transaction.sentBy === user.mobile;
                const isCurrentUserReceived = transaction.receivedBy === user.mobile;
                const isMoneyReceived = isCurrentUserReceived;
                const canEditDelete = transaction.addedBy.id === user?.id;

                return (
                  <View
                    key={transaction.id}
                    style={[
                      styles.transactionCard,
                      transaction.addedBy.id === user?.id
                        ? styles.transactionCardBlue
                        : styles.transactionCardYellow
                    ]}
                  >
                    <View style={styles.transactionHeader}>
                      <View style={styles.transactionLeft}>
                        <View style={styles.transactionNumber}>
                          <Text style={styles.transactionNumberText}>{transactionNumber}</Text>
                        </View>
                        <Text style={styles.transactionType}>
                          {isCurrentUserSent ? 'You paid' : 'You received'}
                        </Text>
                        <View style={[
                          styles.transactionIcon,
                          isMoneyReceived ? styles.transactionIconGreen : styles.transactionIconRed
                        ]}>
                          {isMoneyReceived ? <Plus color="#059646ff" size={16} /> : <Minus color="#f83030ff" size={16} />}
                        </View>
                      </View>
                      <View style={styles.transactionRight}>
                        <View style={styles.transactionAmount}>
                          <IndianRupee color="#6B7280" size={15} />
                          <Text style={[
                            styles.transactionAmountText,
                            { color: isMoneyReceived ? '#059646ff' : '#f83030ff' }
                          ]}>
                            {transaction.amount}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {transaction.description && (
                      <Text style={styles.transactionDescription}>{transaction.description}</Text>
                    )}

                    <View style={styles.transactionFooter}>
                      <View style={styles.transactionDateTime}>
                        <Calendar color="#6B7280" size={12} />
                        <Text style={styles.transactionDate}>{formatDate(transaction.timestamp)}</Text>
                      </View>
                      <View style={styles.transactionDateTime}>
                        <Clock color="#6B7280" size={12} />
                        <Text style={styles.transactionTime}>{formatTime(transaction.timestamp)}</Text>
                      </View>
                      {canEditDelete && (
                        <View style={styles.transactionActions}>
                          <TouchableOpacity
                            onPress={() => openTransactionModal(transaction.type, transaction)}
                            style={styles.transactionAction}
                          >
                            <Edit2 color="#4B5563" size={16} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteTransaction(transaction.id)}
                            style={styles.transactionAction}
                          >
                            <Trash2 color="#EF4444" size={16} />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      {/* Transaction Modal */}
      <Modal
        visible={showAmountModal}
        transparent
        animationType="fade"
        onRequestClose={closeTransactionModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {isEditMode ? 'Edit Transaction' : (transactionType === 'added' ? 'I Paid' : 'I Received')}
            </Text>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Amount (Rs)</Text>
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="0.00"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={styles.input}
                value={description}
                onChangeText={setDescription}
                placeholder="e.g., Lunch, Movie tickets"
                maxLength={100}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={closeTransactionModal}
              >
                <Text style={styles.modalButtonTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSubmit]}
                onPress={handleTransactionSubmit}
                disabled={submitting}
              >
                <Text style={styles.modalButtonText}>
                  {submitting ? (isEditMode ? 'Updating...' : 'Adding...') : (isEditMode ? 'Update' : 'Add')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 16,
    color: '#4B5563',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  errorText: {
    color: '#f83030ff',
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  header: {
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1f75ffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  friendName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  friendMobile: {
    fontSize: 14,
    color: '#6B7280',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  shareSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  shareHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  shareHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shareHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  shareOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingBottom: 16,
    // borderTopWidth: 1,
    // borderTopColor: '#E5E7EB',
  },
  shareOption: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 90,
  },
  shareOptionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    marginTop: 4,
  },
  balanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#4B5563',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 25,
    fontWeight: '700',
    marginBottom: 8,
  },
  lastUpdated: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  infoBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 8,
  },
  infoText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#6B7280',
  },
  boldText: {
    fontWeight: '800',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryAmount: {
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 4,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#4B5563',
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  actionButtonRed: {
    backgroundColor: '#f83030ff',
  },
  actionButtonGreen: {
    backgroundColor: '#059646ff',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginLeft: 8,
  },
  transactionsSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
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
    color: '#9CA3AF',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exportButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2563EB',
    marginLeft: 8,
  },
  emptyTransactions: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    color: '#6B7280',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  transactionCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  transactionCardBlue: {
    backgroundColor: '#eff6ffcc',
    borderColor: '#BFDBFE',
  },
  transactionCardYellow: {
    backgroundColor: '#fef3c76e',
    borderColor: '#FDE68A',
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#6B7280',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  transactionNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  transactionType: {
    fontWeight: '500',
    color: '#111827',
    marginRight: 8,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionIconGreen: {
    backgroundColor: '#D1FAE5',
  },
  transactionIconRed: {
    backgroundColor: '#FEE2E2',
  },
  transactionRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionAmount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionAmountText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 4,
  },
  transactionDescription: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 8,
  },
  transactionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transactionDateTime: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionDate: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  transactionTime: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  transactionActions: {
    flexDirection: 'row',
  },
  transactionAction: {
    padding: 6,
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#F3F4F6',
  },
  modalButtonSubmit: {
    backgroundColor: '#2563EB',
  },
  modalButtonTextCancel: {
    color: '#374151',
    fontWeight: '500',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default Ledger;