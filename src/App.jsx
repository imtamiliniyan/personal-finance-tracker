import React, { useState, useEffect, useRef, useCallback } from 'react';
import { auth, db, isFirebaseConfigured } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

import Navbar from './components/Navbar';
import Header from './components/Header';
import Overview from './components/Overview';
import AddTransaction from './components/AddTransaction';
import Goals from './components/Goals';
import Budget from './components/Budget';
import Trends from './components/Trends';
import SidePanel from './components/SidePanel';
import LockScreen from './components/LockScreen';
import SettingsModal from './components/SettingsModal';
import AuthPage from './components/AuthPage';
import PromptModal from './components/PromptModal';
import Loans from './components/Loans';
import Subscriptions from './components/Subscriptions';
import Investments from './components/Investments';
import LandingPage from './components/LandingPage';

const STORAGE_KEY = 'fintrack-state-v1';
const LAST_UID_KEY = 'fintrack-last-uid';

// New accounts start on a blank ledger. Nothing here is tied to a real person:
// every tab has its own "add your first ..." prompt so a first session is a
// clean slate the user fills in themselves.
const DEFAULT_STATE = {
  userName: '',
  pin: null,
  webauthn: null,
  goals: {},
  budget: [],
  loans: [],
  investments: [],
  subscriptions: [],
  transactions: []
};

const freshState = () => JSON.parse(JSON.stringify(DEFAULT_STATE));

// Returns 'YYYY-MM' of the most recent month that has at least one transaction.
// Falls back to current calendar month if the list is empty.
function mostRecentActiveMonth(transactions) {
  if (!transactions || transactions.length === 0) {
    return new Date().toISOString().slice(0, 7);
  }
  const months = transactions.map((t) => (t.date || '').slice(0, 7)).filter(Boolean);
  if (months.length === 0) return new Date().toISOString().slice(0, 7);
  return months.sort().reverse()[0];
}

function stepMonth(yyyyMM, delta) {
  const [y, m] = yyyyMM.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export default function App() {
  const [state, setState] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  // Set when the user asks to create or change their PIN from Settings.
  const [pinSetup, setPinSetup] = useState(false);

  // Shared month selector — used by Overview, Budget, and Trends
  const [selectedMonth, setSelectedMonth] = useState(null); // null = not yet initialised

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('fintrack-theme') === 'dark';
  });



  // Mirrors `state` for effects that need the latest value without adding
  // it to a dependency array (which would re-subscribe the auth observer).
  const stateRef = useRef(null);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Show Landing Page by default for visitors, or allow landing navigation
  const [showLandingPage, setShowLandingPage] = useState(() => {
    return localStorage.getItem('fintrack-visited-app') !== 'true';
  });

  useEffect(() => {
    localStorage.setItem('fintrack-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    const shouldBeDark = isDarkMode && !showLandingPage && isUnlocked && !pinSetup;
    if (shouldBeDark) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [isDarkMode, showLandingPage, isUnlocked, pinSetup]);

  const [showAuthPage, setShowAuthPage] = useState(false);

  const [user, setUser] = useState(null);

  const [toastMessage, setToastMessage] = useState('');
  const [showToastBar, setShowToastBar] = useState(false);
  const searchInputRef = useRef(null);

  // In-App Modal Dialog State
  const [modalConfig, setModalConfig] = useState({
    // promptId changes on every openPrompt so chained prompts remount the modal
    // with a fresh input instead of carrying the previous answer over.
    promptId: 0,
    isOpen: false,
    title: '',
    message: '',
    defaultValue: '',
    placeholder: '',
    type: 'prompt',
    onConfirm: () => {}
  });

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setShowToastBar(true);
    setTimeout(() => setShowToastBar(false), 1800);
  }, []);

  const openPrompt = useCallback(({ title, message, defaultValue = '', placeholder = '', type = 'prompt', onConfirm }) => {
    setModalConfig((prev) => ({
      promptId: prev.promptId + 1,
      isOpen: true,
      title,
      message,
      defaultValue,
      placeholder,
      type,
      onConfirm: (val) => {
        setModalConfig((cur) => ({ ...cur, isOpen: false }));
        if (onConfirm) onConfirm(val);
      }
    }));
  }, []);

  const closeModal = useCallback(() => {
    setModalConfig((prev) => ({ ...prev, isOpen: false }));
  }, []);

  // 1. Initial State Load
  useEffect(() => {
    let loaded = null;
    try {
      const local = localStorage.getItem(STORAGE_KEY);
      if (local) loaded = JSON.parse(local);
    } catch (e) {}

    const initialState = Object.assign({}, DEFAULT_STATE, loaded || {});
    if (!initialState.goals) initialState.goals = {};
    if (!Array.isArray(initialState.budget)) initialState.budget = [];
    if (!Array.isArray(initialState.loans)) initialState.loans = [];
    if (!Array.isArray(initialState.investments)) initialState.investments = [];
    if (!Array.isArray(initialState.subscriptions)) initialState.subscriptions = [];
    if (!Array.isArray(initialState.transactions)) initialState.transactions = [];

    setState(initialState);
    // Initialise shared month to the most recent month with data
    setSelectedMonth(mostRecentActiveMonth(initialState.transactions));

    // Local-only mode has no cloud account to wait on, so this local read is
    // already the final word on whether a lock is configured. When Firebase
    // is configured, defer that decision to the auth observer below instead -
    // deciding "unlocked" here would race an async cloud fetch that might
    // still deliver a PIN/biometric flag set from another device, and once
    // isUnlocked flips true nothing here ever flips it back.
    if (!isFirebaseConfigured) {
      if (!initialState.pin && !initialState.webauthn?.enabled) {
        setIsUnlocked(true);
      }
    }
  }, []);

  // 2. Auth Observer & Sync
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;

    const hasLock = (s) => !!(s?.pin || s?.webauthn?.enabled);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const previousUid = localStorage.getItem(LAST_UID_KEY);
        try {
          const docRef = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(docRef);
          if (snap.exists() && snap.data()?.data) {
            const cloudState = snap.data().data;
            const updated = Object.assign({}, DEFAULT_STATE, cloudState);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            setState(updated);
            // Re-initialise month after cloud data arrives
            setSelectedMonth(mostRecentActiveMonth(updated.transactions || []));
            setIsUnlocked(!hasLock(updated));
          } else if (previousUid && previousUid !== currentUser.uid) {
            // A different account was signed in on this device. Never let their
            // ledger become this account's starting template.
            const blank = freshState();
            blank.userName = (currentUser.email || '').split('@')[0] || '';
            localStorage.setItem(STORAGE_KEY, JSON.stringify(blank));
            setState(blank);
            setIsUnlocked(true);
          } else {
            // First cloud save for this account: adopt whatever is on this
            // device (local-mode data this same person just entered).
            const prev = stateRef.current;
            const seeded = prev ? { ...prev } : freshState();
            if (!seeded.userName) seeded.userName = (currentUser.email || '').split('@')[0] || '';
            setState(seeded);
            setIsUnlocked(!hasLock(seeded));
          }
          localStorage.setItem(LAST_UID_KEY, currentUser.uid);
        } catch (err) {
          console.warn('Firestore cloud sync notice:', err);
          // Cloud fetch failed (offline, etc.) - decide the lock from
          // whatever's cached locally rather than leaving isUnlocked at
          // whatever stale value a previous session left behind.
          setIsUnlocked(!hasLock(stateRef.current));
        }
      } else {
        // Signed out, or continuing in local-only mode: fall back to
        // whatever's cached locally for this device.
        setIsUnlocked(!hasLock(stateRef.current));
      }
    });

    return () => unsubscribe();
  }, []);

  // Save Helper
  const updateState = useCallback((updater) => {
    setState((prev) => {
      const nextState = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      } catch (e) {}

      if (isFirebaseConfigured && auth && auth.currentUser) {
        const docRef = doc(db, 'users', auth.currentUser.uid);
        setDoc(docRef, { data: nextState, updatedAt: serverTimestamp() }, { merge: true }).catch(
          (err) => console.warn('Firestore save notice:', err)
        );
      }
      return nextState;
    });
  }, []);

  // 3. Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') {
        if (e.key === 'Escape') e.target.blur();
        return;
      }
      if (e.key === '/' || e.key === 's') {
        e.preventDefault();
        if (searchInputRef.current) searchInputRef.current.focus();
      } else if (e.key === 'n' || e.key === 'N' || e.key === 'a' || e.key === 'A') {
        setActiveTab('add');
      } else if (e.key === 'o' || e.key === 'O') {
        setActiveTab('overview');
      } else if (e.key === 'g' || e.key === 'G') {
        setActiveTab('goals');
      } else if (e.key === 'l' || e.key === 'L') {
        setActiveTab('loans');
      } else if (e.key === 'i' || e.key === 'I') {
        setActiveTab('investments');
      } else if (e.key === 'c' || e.key === 'C') {
        setActiveTab('calendar');
      } else if (e.key === 'b' || e.key === 'B') {
        setActiveTab('budget');
      } else if (e.key === 't' || e.key === 'T') {
        setActiveTab('timeline');
      } else if (e.key === 'Escape') {
        setShowSettings(false);
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal]);

  // Account Name Handler
  const handleChangeName = () => {
    openPrompt({
      title: 'Edit Account Holder Name',
      message: 'Enter your name to reflect on printed statements and exported Markdown reports:',
      defaultValue: state?.userName || '',
      placeholder: 'e.g. Alex Fernandes',
      type: 'prompt',
      onConfirm: (newName) => {
        const trimmed = (newName || '').trim();
        if (!trimmed) return;
        updateState((prev) => ({ ...prev, userName: trimmed }));
        showToast(`Account holder updated to ${trimmed}`);
      }
    });
  };

  // Launch cloud version: show Firebase login/signup
  const handleLaunchCloud = () => {
    if (!isFirebaseConfigured) {
      // Firebase not configured — fall back to local mode
      handleLaunchLocal();
      return;
    }
    localStorage.setItem('fintrack-visited-app', 'true');
    setShowLandingPage(false);
    setShowAuthPage(true);
  };

  // Launch local version: skip auth, store in browser only
  const handleLaunchLocal = () => {
    localStorage.setItem('fintrack-visited-app', 'true');
    setShowLandingPage(false);
    setShowAuthPage(false);
  };

  // Month navigation handlers
  const handlePrevMonth = useCallback(() => {
    setSelectedMonth((m) => stepMonth(m || new Date().toISOString().slice(0, 7), -1));
  }, []);

  const handleNextMonth = useCallback(() => {
    setSelectedMonth((m) => stepMonth(m || new Date().toISOString().slice(0, 7), 1));
  }, []);

  const handleStepMonth = useCallback((delta) => {
    setSelectedMonth((m) => stepMonth(m || new Date().toISOString().slice(0, 7), delta));
  }, []);

  // Handlers
  const handleSaveTransaction = (tx) => {
    updateState((prev) => ({
      ...prev,
      transactions: [...(prev.transactions || []), tx]
    }));
    setActiveTab('overview');
  };

  // Save an array of recurring transactions in one shot
  const handleSaveRecurringTransactions = (txArray) => {
    if (!txArray || txArray.length === 0) return;
    updateState((prev) => ({
      ...prev,
      transactions: [...(prev.transactions || []), ...txArray]
    }));
    setActiveTab('overview');
  };

  // Inline date edit for individual transactions
  const handleEditTxDate = useCallback((id, newDate) => {
    updateState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === id ? { ...t, date: newDate } : t
      )
    }));
  }, [updateState]);

  const handleDeleteTransaction = (id) => {
    updateState((prev) => {
      const tx = prev.transactions.find((t) => t.id === id);
      const updatedGoals = { ...prev.goals };
      if (tx && tx.type === 'goal' && tx.goalKey && updatedGoals[tx.goalKey]) {
        updatedGoals[tx.goalKey].current = Math.max(0, updatedGoals[tx.goalKey].current - tx.amount);
      }
      return {
        ...prev,
        goals: updatedGoals,
        transactions: prev.transactions.filter((t) => t.id !== id)
      };
    });
    showToast('Transaction deleted');
  };

  // Investments Handlers
  const handleLogSip = (item) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const sipAmt = item.monthlySip || 0;
    if (sipAmt <= 0) return;

    updateState((prev) => {
      const updatedInvestments = prev.investments.map((inv) =>
        inv.id === item.id
          ? {
              ...inv,
              investedAmount: (inv.investedAmount || 0) + sipAmt,
              currentValue: (inv.currentValue || 0) + sipAmt
            }
          : inv
      );
      const newTx = {
        id: Date.now(),
        type: 'goal',
        category: item.name,
        amount: sipAmt,
        date: todayStr,
        note: `Monthly SIP Investment for ${item.name}`
      };
      return { ...prev, investments: updatedInvestments, transactions: [...prev.transactions, newTx] };
    });
    showToast(`Logged ₹${Math.round(sipAmt)} SIP for ${item.name}`);
  };

  const handleEditInvestment = (item) => {
    openPrompt({
      title: `Update Market Value: ${item.name}`,
      message: 'Enter current valuation (in Rs):',
      defaultValue: String(item.currentValue || item.investedAmount),
      placeholder: 'e.g. 150000',
      type: 'prompt',
      onConfirm: (valStr) => {
        const newVal = parseFloat(valStr);
        if (!newVal || newVal < 0) {
          showToast('Enter a valid amount');
          return;
        }
        openPrompt({
          title: `Update Invested Capital`,
          message: 'Enter total invested capital (in Rs):',
          defaultValue: String(item.investedAmount),
          type: 'prompt',
          onConfirm: (invStr) => {
            const newInv = parseFloat(invStr) || item.investedAmount;
            updateState((prev) => ({
              ...prev,
              investments: prev.investments.map((inv) =>
                inv.id === item.id ? { ...inv, currentValue: newVal, investedAmount: newInv } : inv
              )
            }));
            showToast('Updated investment valuation');
          }
        });
      }
    });
  };

  const handleAddInvestment = () => {
    openPrompt({
      title: 'Select Asset Type',
      message: 'Choose asset type (1: Mutual Fund SIP, 2: Stocks/Demat, 3: Bank FD/RD, 4: Gold/SGB, 5: EPF/PPF):',
      defaultValue: '1',
      placeholder: '1 (SIP), 2 (Stocks), 3 (FD), 4 (Gold), or 5 (PF)',
      type: 'prompt',
      onConfirm: (choice) => {
        const trimmed = (choice || '').trim();
        let type = 'sip';
        if (trimmed === '2') type = 'stocks';
        else if (trimmed === '3') type = 'fd';
        else if (trimmed === '4') type = 'gold';
        else if (trimmed === '5') type = 'pf';

        openPrompt({
          title: 'Investment Name',
          message: 'Enter investment name:',
          placeholder: 'e.g. Parag Parikh Flexi Cap, Zerodha Demat, KVB FD',
          type: 'prompt',
          onConfirm: (nameInput) => {
            const name = (nameInput || '').trim() || 'Investment Account';
            openPrompt({
              title: 'Invested Capital Amount',
              message: 'Enter total invested capital (in Rs):',
              placeholder: 'e.g. 50000',
              type: 'prompt',
              onConfirm: (invStr) => {
                const investedAmt = parseFloat(invStr) || 0;
                openPrompt({
                  title: 'Current Valuation',
                  message: 'Enter current valuation (in Rs):',
                  defaultValue: String(investedAmt),
                  type: 'prompt',
                  onConfirm: (valStr) => {
                    const currentVal = parseFloat(valStr) || investedAmt;
                    openPrompt({
                      title: 'Monthly SIP Amount (Optional)',
                      message: 'Enter monthly SIP commitment (or 0):',
                      defaultValue: type === 'sip' ? '5000' : '0',
                      type: 'prompt',
                      onConfirm: (sipStr) => {
                        const sipAmt = parseFloat(sipStr) || 0;
                        const newInv = {
                          id: 'inv_' + Date.now(),
                          type,
                          name,
                          investedAmount: investedAmt,
                          currentValue: currentVal,
                          monthlySip: sipAmt,
                          notes: ''
                        };
                        updateState((prev) => ({
                          ...prev,
                          investments: [...(prev.investments || []), newInv]
                        }));
                        showToast(`Added ${name} to portfolio`);
                      }
                    });
                  }
                });
              }
            });
          }
        });
      }
    });
  };

  const handleDeleteInvestment = (id, name) => {
    openPrompt({
      title: 'Delete Investment',
      message: `Remove ${name} from your wealth portfolio?`,
      type: 'confirm',
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          investments: prev.investments.filter((inv) => inv.id !== id)
        }));
        showToast('Investment removed');
      }
    });
  };

  const handleUpdateGoalBalance = (key, newCurrent) => {
    updateState((prev) => ({
      ...prev,
      goals: {
        ...prev.goals,
        [key]: { ...prev.goals[key], current: newCurrent }
      }
    }));
  };

  const handleAddGoalContribution = (key, label) => {
    openPrompt({
      title: `Add Contribution to ${label}`,
      message: 'Enter amount to contribute (in Rs):',
      placeholder: 'e.g. 5000',
      type: 'prompt',
      onConfirm: (amtStr) => {
        const amt = parseFloat(amtStr);
        if (!amt || amt <= 0) {
          showToast('Enter a valid amount');
          return;
        }
        updateState((prev) => {
          const goal = prev.goals[key];
          const newCurrent = (goal.current || 0) + amt;
          const newTx = {
            id: Date.now(),
            type: 'goal',
            category: label,
            amount: amt,
            date: new Date().toISOString().slice(0, 10),
            note: '',
            goalKey: key
          };
          return {
            ...prev,
            goals: { ...prev.goals, [key]: { ...goal, current: newCurrent } },
            transactions: [...prev.transactions, newTx]
          };
        });
        showToast('Added ₹' + Math.round(amt) + ' to ' + label);
      }
    });
  };

  const handleAddGoal = () => {
    openPrompt({
      title: 'New Savings Goal',
      message: 'Enter name for your new goal:',
      placeholder: 'e.g. New Laptop, Vacation Fund',
      type: 'prompt',
      onConfirm: (name) => {
        const trimmed = (name || '').trim();
        if (!trimmed) return;
        openPrompt({
          title: `Target for ${trimmed}`,
          message: `Enter target amount for ${trimmed} (in Rs):`,
          placeholder: 'e.g. 85000',
          type: 'prompt',
          onConfirm: (targetStr) => {
            const target = parseFloat(targetStr);
            if (!target || target <= 0) {
              showToast('Enter a valid target amount');
              return;
            }
            const key = 'goal_' + Date.now();
            updateState((prev) => ({
              ...prev,
              goals: {
                ...prev.goals,
                [key]: { label: trimmed, current: 0, target }
              }
            }));
            showToast('Added goal ' + trimmed);
          }
        });
      }
    });
  };

  const handleDeleteGoal = (key, label) => {
    openPrompt({
      title: `Delete Goal`,
      message: `Delete ${label}? Past transactions stay in history.`,
      type: 'confirm',
      onConfirm: () => {
        updateState((prev) => {
          const nextGoals = { ...prev.goals };
          delete nextGoals[key];
          return { ...prev, goals: nextGoals };
        });
        showToast('Goal deleted');
      }
    });
  };

  // Subscriptions Handlers
  const handlePaySubscription = (sub) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    updateState((prev) => {
      const updatedSubs = prev.subscriptions.map((s) =>
        s.id === sub.id ? { ...s, lastPaidDate: todayStr } : s
      );
      const newTx = {
        id: Date.now(),
        type: 'expense',
        category: sub.category || sub.name,
        amount: sub.amount,
        date: todayStr,
        note: `Subscription payment for ${sub.name} (${sub.frequency})`
      };
      return { ...prev, subscriptions: updatedSubs, transactions: [...prev.transactions, newTx] };
    });
    showToast(`Logged ₹${Math.round(sub.amount)} for ${sub.name}`);
  };

  const handleAddSubscription = () => {
    openPrompt({
      title: 'Select Service / Recharge',
      message: 'Choose preset (1: Mobile Recharge 84-Day, 2: Claude Pro, 3: YouTube Premium, 4: Netflix, 5: Spotify, or type custom name):',
      defaultValue: 'Mobile Recharge',
      placeholder: 'Service Name',
      type: 'prompt',
      onConfirm: (serviceInput) => {
        let name = (serviceInput || '').trim();
        let defaultAmt = 1000;
        let defaultFreq = 'monthly';

        if (name === '1' || name.toLowerCase().includes('recharge') || name.toLowerCase().includes('mobile')) {
          name = 'Mobile Recharge (84-Day Pack)';
          defaultAmt = 1050;
          defaultFreq = 'quarterly';
        } else if (name === '2' || name.toLowerCase().includes('claude')) {
          name = 'Claude Pro';
          defaultAmt = 2000;
        } else if (name === '3' || name.toLowerCase().includes('youtube')) {
          name = 'YouTube Premium';
          defaultAmt = 300;
        } else if (name === '4' || name.toLowerCase().includes('netflix')) {
          name = 'Netflix';
          defaultAmt = 649;
        } else if (name === '5' || name.toLowerCase().includes('spotify')) {
          name = 'Spotify';
          defaultAmt = 119;
        }

        openPrompt({
          title: `Billing Frequency for ${name}`,
          message: 'Enter 1 for Monthly, 2 for Quarterly (Every 3 Months), or 3 for Yearly:',
          defaultValue: defaultFreq === 'quarterly' ? '2' : '1',
          placeholder: '1 (Monthly), 2 (Quarterly), or 3 (Yearly)',
          type: 'prompt',
          onConfirm: (freqInput) => {
            const freqVal = (freqInput || '').trim();
            let frequency = 'monthly';
            if (freqVal === '2') frequency = 'quarterly';
            else if (freqVal === '3') frequency = 'yearly';

            openPrompt({
              title: `Subscription Amount`,
              message: `Enter ${frequency} subscription amount (in Rs):`,
              defaultValue: String(defaultAmt),
              placeholder: 'e.g. 1050',
              type: 'prompt',
              onConfirm: (amtStr) => {
                const amt = parseFloat(amtStr) || defaultAmt;
                openPrompt({
                  title: `Billing Due Day`,
                  message: 'Enter day of the month when payment is due (1 - 31):',
                  defaultValue: '5',
                  placeholder: 'e.g. 5',
                  type: 'prompt',
                  onConfirm: (dayStr) => {
                    const day = Math.min(31, Math.max(1, parseInt(dayStr) || 5));
                    const newSub = {
                      id: 'sub_' + Date.now(),
                      name,
                      amount: amt,
                      frequency,
                      billingDay: day,
                      icon: '',
                      category: name,
                      lastPaidDate: ''
                    };
                    updateState((prev) => ({
                      ...prev,
                      subscriptions: [...(prev.subscriptions || []), newSub]
                    }));
                    showToast(`Added ${name} (${frequency}) due on day ${day}`);
                  }
                });
              }
            });
          }
        });
      }
    });
  };

  const handleDeleteSubscription = (id, name) => {
    openPrompt({
      title: 'Delete Subscription',
      message: `Remove ${name} from your subscription calendar?`,
      type: 'confirm',
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          subscriptions: prev.subscriptions.filter((s) => s.id !== id)
        }));
        showToast('Subscription removed');
      }
    });
  };

  // Export .ics iCalendar file for iPhone / Mac / Google Calendar Sync
  const handleExportIcsCalendar = () => {
    const subs = state?.subscriptions || [];
    if (subs.length === 0) {
      showToast('No subscriptions to export');
      return;
    }

    let icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Personal Ledger//Subscription Calendar//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Personal Ledger Subscriptions'
    ];

    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');

    subs.forEach((sub) => {
      const day = String(sub.billingDay || 15).padStart(2, '0');
      const dtStart = `${year}${month}${day}T090000Z`;
      const dtEnd = `${year}${month}${day}T100000Z`;
      let rrule = 'RRULE:FREQ=MONTHLY';
      if (sub.frequency === 'yearly') rrule = 'RRULE:FREQ=YEARLY';
      else if (sub.frequency === 'quarterly') rrule = 'RRULE:FREQ=MONTHLY;INTERVAL=3';

      icsContent.push('BEGIN:VEVENT');
      icsContent.push(`UID:sub_${sub.id}@personal-ledger.app`);
      icsContent.push(`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`);
      icsContent.push(`DTSTART:${dtStart}`);
      icsContent.push(`DTEND:${dtEnd}`);
      icsContent.push(rrule);
      icsContent.push(`SUMMARY:${sub.name} Due (₹${sub.amount})`);
      icsContent.push(`DESCRIPTION:Subscription renewal for ${sub.name} (Amount: ₹${sub.amount} ${sub.frequency}). Log payment on Personal Ledger.`);
      icsContent.push('END:VEVENT');
    });

    icsContent.push('END:VCALENDAR');

    const blob = new Blob([icsContent.join('\r\n')], { type: 'text/calendar;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'personal-ledger-subscriptions.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded .ics calendar sync file');
  };

  // Loans Handlers
  const handlePayEmi = (loan) => {
    updateState((prev) => {
      const updatedLoans = prev.loans.map((l) =>
        l.id === loan.id ? { ...l, paidEmis: (l.paidEmis || 0) + 1 } : l
      );
      const newTx = {
        id: Date.now(),
        type: 'expense',
        category: 'EMI',
        amount: loan.emiAmount,
        date: new Date().toISOString().slice(0, 10),
        note: `EMI payment for ${loan.name} (${loan.lender})`
      };
      return { ...prev, loans: updatedLoans, transactions: [...prev.transactions, newTx] };
    });
    showToast(`Logged ₹${Math.round(loan.emiAmount)} EMI payment (+1) for ${loan.name}`);
  };

  const handleUndoEmi = (loan) => {
    if (!loan.paidEmis || loan.paidEmis <= 0) return;
    updateState((prev) => {
      const updatedLoans = prev.loans.map((l) =>
        l.id === loan.id ? { ...l, paidEmis: Math.max(0, (l.paidEmis || 0) - 1) } : l
      );
      return { ...prev, loans: updatedLoans };
    });
    showToast(`Reverted 1 EMI payment (-1) for ${loan.name}`);
  };

  const handlePayGoldInterest = (loan) => {
    updateState((prev) => {
      const newTx = {
        id: Date.now(),
        type: 'expense',
        category: 'Gold Loan Interest',
        amount: loan.monthlyInterest,
        date: new Date().toISOString().slice(0, 10),
        note: `Monthly interest payment for ${loan.name} (${loan.lender})`
      };
      return { ...prev, transactions: [...prev.transactions, newTx] };
    });
    showToast(`Logged ₹${Math.round(loan.monthlyInterest)} Gold Interest for ${loan.name}`);
  };

  const handleRepayGoldPrincipal = (loan) => {
    const remaining = (loan.totalAmount || 0) - (loan.principalPaid || 0);
    openPrompt({
      title: `Repay Principal: ${loan.name}`,
      message: `Remaining Principal: ₹${Math.round(remaining).toLocaleString('en-IN')}. Enter amount to repay towards releasing gold:`,
      placeholder: 'e.g. 50000',
      type: 'prompt',
      onConfirm: (amtStr) => {
        const amt = parseFloat(amtStr);
        if (!amt || amt <= 0) {
          showToast('Enter a valid repayment amount');
          return;
        }
        updateState((prev) => {
          const updatedLoans = prev.loans.map((l) =>
            l.id === loan.id ? { ...l, principalPaid: (l.principalPaid || 0) + amt } : l
          );
          const newTx = {
            id: Date.now(),
            type: 'goal',
            category: 'Gold Loan Principal',
            amount: amt,
            date: new Date().toISOString().slice(0, 10),
            note: `Principal repayment for ${loan.name} (${loan.lender})`
          };
          return { ...prev, loans: updatedLoans, transactions: [...prev.transactions, newTx] };
        });
        showToast(`Repaid ₹${Math.round(amt)} principal for ${loan.name}`);
      }
    });
  };

  // Friend Loan Handlers
  const handlePayFriendPartial = (loan) => {
    const remaining = (loan.totalAmount || 0) - (loan.amountPaid || 0);
    openPrompt({
      title: `Partial Repayment: ${loan.name}`,
      message: `Remaining Balance owed to ${loan.lender}: ₹${Math.round(remaining).toLocaleString('en-IN')}. Enter partial repayment amount:`,
      placeholder: 'e.g. 5000',
      type: 'prompt',
      onConfirm: (amtStr) => {
        const amt = parseFloat(amtStr);
        if (!amt || amt <= 0) {
          showToast('Enter a valid repayment amount');
          return;
        }
        updateState((prev) => {
          const updatedLoans = prev.loans.map((l) =>
            l.id === loan.id ? { ...l, amountPaid: (l.amountPaid || 0) + amt } : l
          );
          const newTx = {
            id: Date.now(),
            type: 'goal',
            category: 'Friend Loan Repayment',
            amount: amt,
            date: new Date().toISOString().slice(0, 10),
            note: `Partial loan repayment to ${loan.lender}`
          };
          return { ...prev, loans: updatedLoans, transactions: [...prev.transactions, newTx] };
        });
        showToast(`Paid ₹${Math.round(amt)} partially to ${loan.lender}`);
      }
    });
  };

  const handlePayFriendFull = (loan) => {
    const remaining = Math.max(0, (loan.totalAmount || 0) - (loan.amountPaid || 0));
    openPrompt({
      title: `Full Loan Repayment`,
      message: `Pay full remaining balance ₹${Math.round(remaining).toLocaleString('en-IN')} to ${loan.lender}?`,
      type: 'confirm',
      onConfirm: () => {
        updateState((prev) => {
          const updatedLoans = prev.loans.map((l) =>
            l.id === loan.id ? { ...l, amountPaid: l.totalAmount } : l
          );
          const newTx = {
            id: Date.now(),
            type: 'goal',
            category: 'Friend Loan Repayment',
            amount: remaining,
            date: new Date().toISOString().slice(0, 10),
            note: `Full loan repayment to ${loan.lender}`
          };
          return { ...prev, loans: updatedLoans, transactions: [...prev.transactions, newTx] };
        });
        showToast(`Paid full ₹${Math.round(remaining)} to ${loan.lender}!`);
      }
    });
  };

  const handleEditLoan = (loan) => {
    if (loan.type === 'gold') {
      openPrompt({
        title: `Edit ${loan.name}`,
        message: 'Enter total borrowed principal (in Rs):',
        defaultValue: String(loan.totalAmount),
        type: 'prompt',
        onConfirm: (totalStr) => {
          const total = parseFloat(totalStr) || loan.totalAmount;
          openPrompt({
            title: `Edit Interest Rate for ${loan.name}`,
            message: 'Enter monthly interest amount (in Rs):',
            defaultValue: String(loan.monthlyInterest),
            type: 'prompt',
            onConfirm: (intStr) => {
              const interest = parseFloat(intStr) || loan.monthlyInterest;
              updateState((prev) => ({
                ...prev,
                loans: prev.loans.map((l) =>
                  l.id === loan.id ? { ...l, totalAmount: total, monthlyInterest: interest } : l
                )
              }));
              showToast('Updated Gold Loan details');
            }
          });
        }
      });
    } else if (loan.type === 'friend') {
      openPrompt({
        title: `Edit ${loan.name}`,
        message: 'Enter total borrowed amount (in Rs):',
        defaultValue: String(loan.totalAmount),
        type: 'prompt',
        onConfirm: (totalStr) => {
          const total = parseFloat(totalStr) || loan.totalAmount;
          openPrompt({
            title: `Edit Amount Paid So Far`,
            message: 'Enter amount paid so far (in Rs):',
            defaultValue: String(loan.amountPaid || 0),
            type: 'prompt',
            onConfirm: (paidStr) => {
              const paid = parseFloat(paidStr) || 0;
              updateState((prev) => ({
                ...prev,
                loans: prev.loans.map((l) =>
                  l.id === loan.id ? { ...l, totalAmount: total, amountPaid: paid } : l
                )
              }));
              showToast('Updated Friend Loan details');
            }
          });
        }
      });
    } else {
      openPrompt({
        title: `Edit ${loan.name}: Total Value`,
        message: 'Enter total loan value (in Rs):',
        defaultValue: String(loan.totalAmount),
        type: 'prompt',
        onConfirm: (totalStr) => {
          const total = parseFloat(totalStr) || loan.totalAmount;
          openPrompt({
            title: `Edit Monthly EMI`,
            message: 'Enter monthly EMI amount (in Rs):',
            defaultValue: String(loan.emiAmount),
            type: 'prompt',
            onConfirm: (emiStr) => {
              const emi = parseFloat(emiStr) || loan.emiAmount;
              openPrompt({
                title: `Edit Total Tenure (Months)`,
                message: 'Total number of EMIs:',
                defaultValue: String(loan.totalEmis),
                type: 'prompt',
                onConfirm: (tenureStr) => {
                  const tenure = parseInt(tenureStr) || loan.totalEmis;
                  openPrompt({
                    title: `Edit EMIs Paid Count`,
                    message: 'Number of EMIs paid so far:',
                    defaultValue: String(loan.paidEmis),
                    type: 'prompt',
                    onConfirm: (paidStr) => {
                      const paid = parseInt(paidStr) || loan.paidEmis;
                      updateState((prev) => ({
                        ...prev,
                        loans: prev.loans.map((l) =>
                          l.id === loan.id
                            ? { ...l, totalAmount: total, emiAmount: emi, totalEmis: tenure, paidEmis: paid }
                            : l
                        )
                      }));
                      showToast('Updated EMI Loan details');
                    }
                  });
                }
              });
            }
          });
        }
      });
    }
  };

  const handleAddLoan = () => {
    openPrompt({
      title: 'Select Debt Type',
      message: 'Choose debt type (1: Bank EMI Loan, 2: Bank Gold Pledge, 3: Loan from Friend):',
      defaultValue: '1',
      placeholder: '1 (EMI), 2 (Gold), or 3 (Friend)',
      type: 'prompt',
      onConfirm: (choice) => {
        const trimmed = (choice || '').trim();
        if (trimmed === '2') {
          openPrompt({
            title: 'Gold Loan: Bank Selector',
            message: 'Select Bank (1: Karur Vysya Bank, 2: Canara Bank, 3: State Bank of India, or type custom bank name):',
            defaultValue: 'Karur Vysya Bank',
            placeholder: 'Bank Name',
            type: 'prompt',
            onConfirm: (bankInput) => {
              let bankName = (bankInput || '').trim();
              if (bankName === '1') bankName = 'Karur Vysya Bank';
              else if (bankName === '2') bankName = 'Canara Bank';
              else if (bankName === '3') bankName = 'State Bank of India (SBI)';

              openPrompt({
                title: 'Gold Pledge Description',
                message: `Name for this pledge at ${bankName}:`,
                placeholder: 'e.g. KVB Gold Pledge #1',
                type: 'prompt',
                onConfirm: (loanName) => {
                  const name = (loanName || '').trim() || `Gold Loan (${bankName})`;
                  openPrompt({
                    title: 'Pledged Gold Weight',
                    message: 'Enter gold weight in grams (e.g. 24 for 3 pavan):',
                    placeholder: 'e.g. 24',
                    type: 'prompt',
                    onConfirm: (gramsStr) => {
                      const grams = parseFloat(gramsStr) || 8;
                      openPrompt({
                        title: 'Principal Borrowed Amount',
                        message: 'Enter total principal borrowed (in Rs):',
                        placeholder: 'e.g. 150000',
                        type: 'prompt',
                        onConfirm: (principalStr) => {
                          const principal = parseFloat(principalStr) || 100000;
                          openPrompt({
                            title: 'Monthly Interest Amount',
                            message: 'Enter monthly interest payment (in Rs):',
                            placeholder: 'e.g. 1250',
                            type: 'prompt',
                            onConfirm: (interestStr) => {
                              const interest = parseFloat(interestStr) || 1000;
                              const newGoldLoan = {
                                id: 'gold_' + Date.now(),
                                type: 'gold',
                                name: name,
                                lender: bankName,
                                totalAmount: principal,
                                monthlyInterest: interest,
                                goldGrams: grams,
                                goldItems: `${grams}g Pledged Jewelry`,
                                principalPaid: 0
                              };
                              updateState((prev) => ({
                                ...prev,
                                loans: [...(prev.loans || []), newGoldLoan]
                              }));
                              showToast(`Added Gold Loan at ${bankName}`);
                            }
                          });
                        }
                      });
                    }
                  });
                }
              });
            }
          });
        } else if (trimmed === '3') {
          openPrompt({
            title: 'Friend / Person Name',
            message: 'Enter friend or lender name:',
            placeholder: 'e.g. Person1, Kumar',
            type: 'prompt',
            onConfirm: (personInput) => {
              const personName = (personInput || '').trim() || 'Friend';
              openPrompt({
                title: 'Loan Description',
                message: 'Enter loan title:',
                placeholder: 'e.g. Personal Loan / Emergency Cash',
                type: 'prompt',
                onConfirm: (titleInput) => {
                  const title = (titleInput || '').trim() || `Loan from ${personName}`;
                  openPrompt({
                    title: 'Total Borrowed Amount',
                    message: `Total amount borrowed from ${personName} (in Rs):`,
                    placeholder: 'e.g. 10000',
                    type: 'prompt',
                    onConfirm: (amtStr) => {
                      const totalAmt = parseFloat(amtStr) || 10000;
                      const newFriendLoan = {
                        id: 'friend_' + Date.now(),
                        type: 'friend',
                        name: title,
                        lender: personName,
                        totalAmount: totalAmt,
                        amountPaid: 0
                      };
                      updateState((prev) => ({
                        ...prev,
                        loans: [...(prev.loans || []), newFriendLoan]
                      }));
                      showToast(`Added ₹${Math.round(totalAmt)} loan from ${personName}`);
                    }
                  });
                }
              });
            }
          });
        } else {
          openPrompt({
            title: 'Bank / Lender Name',
            message: 'Enter lender bank (or 1: Karur Vysya Bank, 2: Canara Bank, 3: SBI):',
            placeholder: 'e.g. Canara Bank, HDFC',
            type: 'prompt',
            onConfirm: (lenderInput) => {
              let lender = (lenderInput || '').trim() || 'Bank';
              if (lender === '1') lender = 'Karur Vysya Bank';
              else if (lender === '2') lender = 'Canara Bank';
              else if (lender === '3') lender = 'State Bank of India (SBI)';

              openPrompt({
                title: 'EMI Loan Description',
                message: 'Enter loan description:',
                placeholder: 'e.g. Daikin AC / Bike EMI',
                type: 'prompt',
                onConfirm: (loanName) => {
                  const name = (loanName || '').trim() || 'EMI Loan';
                  openPrompt({
                    title: 'Total Loan Value',
                    message: 'Enter total loan value (in Rs):',
                    placeholder: 'e.g. 56000',
                    type: 'prompt',
                    onConfirm: (totalStr) => {
                      const total = parseFloat(totalStr) || 50000;
                      openPrompt({
                        title: 'Monthly EMI Amount',
                        message: 'Enter monthly EMI payment (in Rs):',
                        placeholder: 'e.g. 5600',
                        type: 'prompt',
                        onConfirm: (emiStr) => {
                          const emi = parseFloat(emiStr) || 5000;
                          openPrompt({
                            title: 'Tenure in Months',
                            message: 'Total number of EMIs (months):',
                            placeholder: 'e.g. 10',
                            type: 'prompt',
                            onConfirm: (tenureStr) => {
                              const tenure = parseInt(tenureStr) || Math.round(total / emi) || 10;
                              const newEmiLoan = {
                                id: 'loan_' + Date.now(),
                                type: 'emi',
                                name: name,
                                lender: lender,
                                totalAmount: total,
                                emiAmount: emi,
                                totalEmis: tenure,
                                paidEmis: 0
                              };
                              updateState((prev) => ({
                                ...prev,
                                loans: [...(prev.loans || []), newEmiLoan]
                              }));
                              showToast(`Added ${name} (${lender})`);
                            }
                          });
                        }
                      });
                    }
                  });
                }
              });
            }
          });
        }
      }
    });
  };

  const handleDeleteLoan = (id, name) => {
    openPrompt({
      title: 'Delete Debt / Loan',
      message: `Remove ${name} from your debt tracker?`,
      type: 'confirm',
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          loans: prev.loans.filter((l) => l.id !== id)
        }));
        showToast('Loan deleted');
      }
    });
  };

  const handleDeleteBudgetItem = (idx, name) => {
    openPrompt({
      title: 'Remove Budget Category',
      message: `Remove ${name} from your planned monthly budget?`,
      type: 'confirm',
      onConfirm: () => {
        updateState((prev) => {
          const nextBudget = [...prev.budget];
          nextBudget.splice(idx, 1);
          return { ...prev, budget: nextBudget };
        });
        showToast('Removed ' + name);
      }
    });
  };

  const handleAddBudgetItem = () => {
    openPrompt({
      title: 'New Budget Category',
      message: 'Enter category name:',
      placeholder: 'e.g. Internet Bill, Gym Membership',
      type: 'prompt',
      onConfirm: (name) => {
        const trimmed = (name || '').trim();
        if (!trimmed) return;
        openPrompt({
          title: `Monthly Amount for ${trimmed}`,
          message: `Planned monthly amount for ${trimmed} (in Rs):`,
          placeholder: 'e.g. 1500',
          type: 'prompt',
          onConfirm: (amtStr) => {
            const amt = parseFloat(amtStr);
            if (!amt || amt <= 0) {
              showToast('Enter a valid amount');
              return;
            }
            updateState((prev) => ({
              ...prev,
              budget: [...prev.budget, { name: trimmed, planned: amt }]
            }));
            showToast('Added ' + trimmed + ' to budget');
          }
        });
      }
    });
  };

  const handleLogout = async () => {
    setShowSettings(false);
    const wasSignedIn = !!(isFirebaseConfigured && auth && auth.currentUser);
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch (e) {
        console.error('Sign out error:', e);
      }
    }
    localStorage.removeItem('fintrack-visited-app');
    // Signing out of a cloud account drops the cached copy of that account's
    // ledger (it lives in Firestore), so the next person to use this device
    // starts blank instead of inheriting someone else's data. Local-only mode
    // has no cloud copy, so its data stays put.
    if (wasSignedIn) {
      localStorage.removeItem(STORAGE_KEY);
      setState(freshState());
      setIsUnlocked(true);
    }
    setUser(null);
    setShowLandingPage(true);
  };

  const handleExportCSV = () => {
    const rows = [['Date', 'Type', 'Category', 'Amount', 'Note']];
    (state?.transactions || [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach((t) => {
        rows.push([t.date, t.type, t.category, t.amount, t.note || '']);
      });
    const csv = rows
      .map((r) =>
        r
          .map((field) => {
            const s = String(field);
            return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
          })
          .join(',')
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('CSV downloaded');
  };

  const handleToggleBiometrics = async () => {
    if (state?.webauthn?.enabled) {
      updateState((prev) => ({ ...prev, webauthn: { ...prev.webauthn, enabled: false } }));
      showToast('Biometric lock disabled');
    } else {
      if (!window.PublicKeyCredential || !navigator.credentials?.create) {
        showToast('Biometrics not supported on this browser');
        return;
      }
      try {
        const challenge = new Uint8Array(32);
        window.crypto.getRandomValues(challenge);
        const userId = new Uint8Array(16);
        window.crypto.getRandomValues(userId);

        const credential = await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: 'Personal Ledger' },
            user: {
              id: userId,
              name: user?.email || 'personal-ledger-user',
              displayName: 'Personal Ledger Owner'
            },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
            authenticatorSelection: { userVerification: 'preferred' },
            timeout: 60000
          }
        });
        if (credential) {
          updateState((prev) => ({
            ...prev,
            webauthn: { rawId: Array.from(new Uint8Array(credential.rawId)), enabled: true }
          }));
          showToast('Touch ID / Face ID configured!');
        }
      } catch (e) {
        showToast('Biometric setup canceled');
      }
    }
  };

  // 1. Render Landing Page FIRST if requested or on initial visit
  if (showLandingPage) {
    return <LandingPage onLaunchCloud={handleLaunchCloud} onLaunchLocal={handleLaunchLocal} />;
  }

  // Show Firebase Auth page when cloud version is chosen
  if (showAuthPage && isFirebaseConfigured) {
    return (
      <AuthPage
        onContinueOffline={handleLaunchLocal}
        onAuthSuccess={() => setShowAuthPage(false)}
      />
    );
  }

  // 2. Rendering state loading
  if (!state) {
    return (
      <div class="loading-screen">
        <div class="spinner"></div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px' }}>opening the ledger…</div>
      </div>
    );
  }

  // 3a. Creating or changing a PIN from Settings: enter it, then confirm it.
  if (pinSetup) {
    return (
      <LockScreen
        key={state.pin ? 'pin-change' : 'pin-setup'}
        mode={state.pin ? 'change' : 'setup'}
        state={state}
        onUnlockSuccess={() => {
          setPinSetup(false);
          setIsUnlocked(true);
        }}
        onSavePin={(newPin) => {
          updateState((prev) => ({ ...prev, pin: newPin }));
          showToast('PIN saved — you will be asked for it next time');
        }}
        onSkipPin={() => {
          setPinSetup(false);
          setIsUnlocked(true);
        }}
      />
    );
  }

  // 3b. Render LockScreen if PIN or biometrics are configured
  if (!isUnlocked && (state.pin || state.webauthn?.enabled)) {
    return (
      <LockScreen
        mode="unlock"
        state={state}
        onUnlockSuccess={() => setIsUnlocked(true)}
        onSavePin={(newPin) => updateState((prev) => ({ ...prev, pin: newPin }))}
        onSkipPin={() => setIsUnlocked(true)}
      />
    );
  }

  return (
    <div class="app-layout">
      {/* Sidebar & Bottom Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setShowSettings(true)}
        onOpenLanding={() => setShowLandingPage(true)}
        state={state}
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode(!isDarkMode)}
      />

      {/* Main Workspace */}
      <div class="desktop-workspace">
        <Header
          activeTab={activeTab}
          onOpenSettings={() => setShowSettings(true)}
          onAddClick={() => {
            if (activeTab === 'goals') handleAddGoal();
            else if (activeTab === 'budget') handleAddBudgetItem();
            else if (activeTab === 'loans') handleAddLoan();
            else if (activeTab === 'investments') handleAddInvestment();
            else if (activeTab === 'calendar') handleAddSubscription();
            else setActiveTab('add');
          }}
          isDarkMode={isDarkMode}
          onToggleTheme={() => setIsDarkMode(!isDarkMode)}
        />

        <main>
          <div class="tab-primary">
            {activeTab === 'overview' && (
              <Overview
                state={state}
                onDeleteTx={handleDeleteTransaction}
                onEditTxDate={handleEditTxDate}
                searchInputRef={searchInputRef}
                showToast={showToast}
                selectedMonth={selectedMonth || new Date().toISOString().slice(0, 7)}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
              />
            )}
            {activeTab === 'add' && (
              <AddTransaction
                state={state}
                onSaveTx={handleSaveTransaction}
                onSaveRecurringTxs={handleSaveRecurringTransactions}
                showToast={showToast}
              />
            )}
            {activeTab === 'goals' && (
              <Goals
                state={state}
                onUpdateGoal={handleUpdateGoalBalance}
                onAddContribution={handleAddGoalContribution}
                onAddGoal={handleAddGoal}
                onDeleteGoal={handleDeleteGoal}
                showToast={showToast}
              />
            )}
            {activeTab === 'loans' && (
              <Loans
                state={state}
                onPayEmi={handlePayEmi}
                onUndoEmi={handleUndoEmi}
                onPayGoldInterest={handlePayGoldInterest}
                onRepayGoldPrincipal={handleRepayGoldPrincipal}
                onPayFriendPartial={handlePayFriendPartial}
                onPayFriendFull={handlePayFriendFull}
                onAddLoan={handleAddLoan}
                onDeleteLoan={handleDeleteLoan}
                onEditLoan={handleEditLoan}
              />
            )}
            {activeTab === 'investments' && (
              <Investments
                state={state}
                onLogSip={handleLogSip}
                onAddInvestment={handleAddInvestment}
                onEditInvestment={handleEditInvestment}
                onDeleteInvestment={handleDeleteInvestment}
              />
            )}
            {activeTab === 'calendar' && (
              <Subscriptions
                state={state}
                onPaySubscription={handlePaySubscription}
                onAddSubscription={handleAddSubscription}
                onDeleteSubscription={handleDeleteSubscription}
                onExportIcsCalendar={handleExportIcsCalendar}
              />
            )}
            {activeTab === 'budget' && (
              <Budget
                state={state}
                onDeleteBudgetItem={handleDeleteBudgetItem}
                onAddBudgetItem={handleAddBudgetItem}
                selectedMonth={selectedMonth || new Date().toISOString().slice(0, 7)}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
              />
            )}
            {activeTab === 'timeline' && (
              <Trends
                state={state}
                selectedMonth={selectedMonth || new Date().toISOString().slice(0, 7)}
                onStepMonth={handleStepMonth}
              />
            )}
          </div>

          {/* Desktop Right Side Panel */}
          <SidePanel state={state} />
        </main>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          state={state}
          onClose={() => setShowSettings(false)}
          onToggleBiometrics={handleToggleBiometrics}
          onChangePin={() => {
            setShowSettings(false);
            setPinSetup(true);
          }}
          onRemovePin={() => {
            updateState((prev) => ({ ...prev, pin: null }));
            showToast('PIN removed');
            setShowSettings(false);
          }}
          onChangeName={handleChangeName}
          onOpenLanding={() => {
            setShowSettings(false);
            setShowLandingPage(true);
          }}
          onLogout={handleLogout}
          onExportCSV={handleExportCSV}
          onImportJSON={(importedState) => updateState(importedState)}
          onResetData={() => {
            openPrompt({
              title: 'Reset All Data',
              message: 'This clears all transactions, goals, and budget edits on this device. Continue?',
              type: 'confirm',
              onConfirm: () => {
                updateState(freshState());
                setShowSettings(false);
                showToast('Reset done');
              }
            });
          }}
          showToast={showToast}
        />
      )}

      {/* In-App Passbook Styled Prompt/Confirm Modal Popup */}
      <PromptModal
        key={modalConfig.promptId}
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        defaultValue={modalConfig.defaultValue}
        placeholder={modalConfig.placeholder}
        type={modalConfig.type}
        onConfirm={modalConfig.onConfirm}
        onCancel={closeModal}
      />

      {/* Global Toast Banner */}
      <div class={`toast ${showToastBar ? 'show' : ''}`}>{toastMessage}</div>
    </div>
  );
}
