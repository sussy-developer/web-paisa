import { useCallback, useEffect, useState } from 'react';
import {
  fetchUserAttributes,
  getCurrentUser,
  signOut,
} from 'aws-amplify/auth';
import {
  BarChart3,
  Home,
  List,
  Plus,
  User,
} from 'lucide-react';
import { AuthFlow } from './components/AuthFlow';
import { DashboardView } from './components/DashboardView';
import { AllExpensesView } from './components/AllExpensesView';
import { AnalyticsView } from './components/AnalyticsView';
import { ProfileView } from './components/ProfileView';
import { AddExpenseDialog } from './components/AddExpenseDialog';
import { DeleteDialog } from './components/DeleteDialog';
import {
  CUSTOM_NAME_KEY,
  clearLocalExpenseCache,
  persistNewExpense,
  removeExpense,
  syncAndLoadExpenses,
} from './services/expenseSyncService';
import {
  parseNumericAmount,
  type CategoryOption,
  type Expense,
  type TabKey,
} from './types/expense';

const NAV_ITEMS: { id: TabKey; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'expenses', label: 'Expenses', icon: List },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalExpensesAmount, setTotalExpensesAmount] = useState('₹0.00');
  const [incomeAmount] = useState('₹0.00');
  const [remainingAmount] = useState('₹0.00');

  const [syncing, setSyncing] = useState(false);
  const [lastSyncNote, setLastSyncNote] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const recalculateTotal = (list: Expense[]) => {
    const total = list.reduce(
      (sum, item) => sum + parseNumericAmount(item.amount),
      0
    );
    setTotalExpensesAmount(`₹${total.toFixed(2)}`);
  };

  const loadExpenses = useCallback(async (uid?: string) => {
    setSyncing(true);
    try {
      const loaded = await syncAndLoadExpenses(uid);
      const normalized: Expense[] = loaded.map((item) => ({
        ...item,
        amount: item.amount.replace('$', '₹'),
      }));
      setExpenses(normalized);
      recalculateTotal(normalized);
      setLastSyncNote('Synced with AWS DynamoDB');
    } catch (err) {
      console.error('Unable to sync expenses:', err);
      setLastSyncNote('Offline localStorage cache');
    } finally {
      setSyncing(false);
    }
  }, []);

  const initializeUserSession = useCallback(async () => {
    try {
      const savedName = localStorage.getItem(CUSTOM_NAME_KEY);
      if (savedName) setUserName(savedName);

      const user = await getCurrentUser();
      const uid = user.userId || '';
      setCurrentUserId(uid);
      setIsAuthenticated(true);

      try {
        const attributes = await fetchUserAttributes();
        if (!savedName && attributes.name) {
          setUserName(attributes.name);
        } else if (!savedName && attributes.email) {
          setUserName(attributes.email.split('@')[0]);
        }
        if (attributes.email) {
          setUserEmail(attributes.email);
        }
      } catch (attrErr) {
        console.warn('Unable to load user attributes:', attrErr);
      }

      await loadExpenses(uid);
    } catch {
      setIsAuthenticated(false);
    } finally {
      setIsCheckingAuth(false);
    }
  }, [loadExpenses]);

  useEffect(() => {
    initializeUserSession();
  }, [initializeUserSession]);

  const handleAuthSuccess = async () => {
    setIsCheckingAuth(true);
    await initializeUserSession();
  };

  const handleSaveExpense = async (data: {
    amount: string;
    category: CategoryOption;
    date: string;
    description: string;
  }) => {
    const newExpense: Expense = {
      id: Date.now().toString(),
      title: data.description || data.category.name,
      date: data.date,
      amount: `-₹${data.amount}`,
      category: data.category.id,
      iconBgColor: data.category.badgeBgColor,
    };

    const { expenses: updated, syncedToCloud } = await persistNewExpense(
      newExpense,
      currentUserId,
      expenses
    );
    setExpenses(updated);
    recalculateTotal(updated);
    setLastSyncNote(
      syncedToCloud ? 'Synced to DynamoDB' : 'Saved offline (localStorage)'
    );
  };

  const handleConfirmDelete = async (id: string) => {
    const { expenses: updated, syncedToCloud } = await removeExpense(id, expenses);
    setExpenses(updated);
    recalculateTotal(updated);
    setLastSyncNote(
      syncedToCloud ? 'Deleted from DynamoDB' : 'Removed locally (offline)'
    );
    setExpenseToDelete(null);
  };

  const handleLogout = async () => {
    await signOut();
    clearLocalExpenseCache();
    setExpenses([]);
    setTotalExpensesAmount('₹0.00');
    setUserName('');
    setUserEmail('');
    setCurrentUserId('');
    setIsAuthenticated(false);
    setActiveTab('home');
  };

  if (isCheckingAuth) {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 44,
              height: 44,
              margin: '0 auto 1rem',
              borderRadius: '50%',
              border: '3px solid rgba(255, 94, 30, 0.25)',
              borderTopColor: '#FF5E1E',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Connecting to Cognito &amp; AWS DynamoDB...
          </p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <AuthFlow initialScreen="getStarted" onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="app-layout">
      {/* Desktop Sidebar */}
      <aside className="glass-card sidebar-nav" aria-label="Primary navigation">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.25rem 0.5rem 1.25rem',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            marginBottom: '1rem',
          }}
        >
          <img
            src="/favicon.png"
            alt="Paisa Tracker"
            style={{ width: 36, height: 36, borderRadius: 10 }}
          />
          <div>
            <p style={{ fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.2 }}>
              Paisa Tracker
            </p>
            <p style={{ fontSize: '0.72rem', color: '#FF7A1A', fontWeight: 600 }}>
              Web Demo · Shared AWS
            </p>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.78rem 0.95rem',
                  borderRadius: 14,
                  border: active
                    ? '1px solid rgba(255, 110, 48, 0.4)'
                    : '1px solid transparent',
                  background: active
                    ? 'linear-gradient(135deg, rgba(255,160,28,0.2), rgba(255,94,30,0.2))'
                    : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--text-muted)',
                  fontWeight: active ? 700 : 600,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={18} color={active ? '#FF7A1A' : '#9C8F84'} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          className="btn-orange"
          onClick={() => setIsAddOpen(true)}
          style={{ width: '100%' }}
        >
          <Plus size={18} />
          Add Expense
        </button>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'home' && (
          <DashboardView
            userName={userName}
            expenses={expenses}
            totalExpensesAmount={totalExpensesAmount}
            incomeAmount={incomeAmount}
            remainingAmount={remainingAmount}
            syncing={syncing}
            lastSyncNote={lastSyncNote}
            onSyncNow={() => loadExpenses(currentUserId)}
            onAddExpense={() => setIsAddOpen(true)}
            onSeeAll={(tab) => setActiveTab(tab)}
            onPromptDelete={(exp) => setExpenseToDelete(exp)}
          />
        )}

        {activeTab === 'expenses' && (
          <AllExpensesView
            expenses={expenses}
            onPromptDelete={(exp) => setExpenseToDelete(exp)}
            onAddExpense={() => setIsAddOpen(true)}
          />
        )}

        {activeTab === 'analytics' && <AnalyticsView expenses={expenses} />}

        {activeTab === 'profile' && (
          <ProfileView
            userName={userName}
            userEmail={userEmail}
            userId={currentUserId}
            expenses={expenses}
            onUpdateUsername={(name) => setUserName(name)}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Mobile Floating Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.2rem',
                background: 'none',
                border: 'none',
                color: active ? '#FF7A1A' : 'var(--text-muted)',
                fontSize: '0.72rem',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
                padding: '0.25rem 0.5rem',
              }}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Native <dialog> Modals */}
      <AddExpenseDialog
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSaveExpense={handleSaveExpense}
      />

      <DeleteDialog
        expense={expenseToDelete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setExpenseToDelete(null)}
      />
    </div>
  );
}
