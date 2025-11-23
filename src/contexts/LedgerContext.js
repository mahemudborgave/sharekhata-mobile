import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import axios from 'axios';

// Update this based on your setup (same as AuthContext)
// import {  } from '@env';
const API_BASE_URL= "https://sharekhataserver.eventapply.in";

const LedgerContext = createContext();

export const useLedger = () => {
  const context = useContext(LedgerContext);
  if (!context) {
    throw new Error('useLedger must be used within LedgerProvider');
  }
  return context;
};

export const LedgerProvider = ({ children }) => {
  const [ledgers, setLedgers] = useState([]);
  const [personalExpenseSummary, setPersonalExpenseSummary] = useState({
    today: 0,
    lastWeek: 0,
    yesterday: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Use refs to avoid stale closures
  const lastFetchTimeRef = useRef(null);
  const ledgersRef = useRef([]);

  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

  const fetchLedgers = useCallback(async (forceRefresh = false) => {
    // Check if we should use cached data
    const now = Date.now();
    if (!forceRefresh && lastFetchTimeRef.current && (now - lastFetchTimeRef.current) < CACHE_DURATION && ledgersRef.current.length > 0) {
      console.log('Using cached ledger data');
      return { ledgers: ledgersRef.current, personalExpenseSummary };
    }

    try {
      setLoading(true);
      setError('');

      // Fetch both ledgers and personal expense summary
      const [ledgersResponse, expenseResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/ledger`),
        axios.get(`${API_BASE_URL}/personal-expense/summary`).catch(() => ({
          data: { summary: { today: 0, lastWeek: 0, yesterday: 0 } }
        }))
      ]);

      // Fetch full transaction data for each ledger
      const ledgersWithTransactions = await Promise.all(
        ledgersResponse.data.ledgers.map(async (ledger) => {
          try {
            const ledgerResponse = await axios.get(`${API_BASE_URL}/ledger/${ledger.id}`);
            return {
              ...ledger,
              transactions: ledgerResponse.data.ledger.transactions
            };
          } catch (error) {
            console.error(`Failed to fetch transactions for ledger ${ledger.id}:`, error);
            return ledger;
          }
        })
      );

      // Sort ledgers by updatedAt in descending order
      const sortedLedgers = ledgersWithTransactions.sort((a, b) => {
        const dateA = new Date(a.updatedAt || a.lastUpdated || 0);
        const dateB = new Date(b.updatedAt || b.lastUpdated || 0);
        return dateB - dateA;
      });

      // Update both state and ref
      setLedgers(sortedLedgers);
      ledgersRef.current = sortedLedgers;
      setPersonalExpenseSummary(expenseResponse.data.summary);
      lastFetchTimeRef.current = now;

      console.log('Ledgers fetched successfully:', sortedLedgers.length);
      return { ledgers: sortedLedgers, personalExpenseSummary: expenseResponse.data.summary };
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load data');
      throw error;
    } finally {
      setLoading(false);
    }
  }, []); // Empty dependency array - uses refs instead

  const updateSingleLedger = useCallback((ledgerId, updatedData) => {
    setLedgers(prevLedgers => {
      const updated = prevLedgers.map(ledger => 
        ledger.id === ledgerId ? { ...ledger, ...updatedData } : ledger
      );
      ledgersRef.current = updated;
      return updated;
    });
  }, []);

  const invalidateCache = useCallback(() => {
    lastFetchTimeRef.current = null;
  }, []);

  // Add a method to refresh after transaction
  const refreshAfterTransaction = useCallback(async () => {
    console.log('Refreshing ledgers after transaction...');
    await fetchLedgers(true); // Force refresh
  }, [fetchLedgers]);

  const value = {
    ledgers,
    personalExpenseSummary,
    loading,
    error,
    fetchLedgers,
    updateSingleLedger,
    invalidateCache,
    refreshAfterTransaction
  };

  return (
    <LedgerContext.Provider value={value}>
      {children}
    </LedgerContext.Provider>
  );
};