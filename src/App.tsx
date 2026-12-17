import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { animate } from 'animejs';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  fetchUserAttributes,
  getCurrentUser,
  signOut,
} from 'aws-amplify/auth';
import {
  BarChart3,
  Bell,
  ChevronDown,
  Home,
  LayoutGrid,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Wallet,
} from 'lucide-react';
import { AuthFlow } from './components/AuthFlow';
import { AmbientBackground } from './components/AmbientBackground';
import { AnimatedCursor } from './components/AnimatedCursor';
import { SplashLoader } from './components/SplashLoader';
import { ThemeToggle } from './components/ThemeToggle';
import { DashboardView } from './components/DashboardView';
import { AllExpensesView } from './components/AllExpensesView';
import { AnalyticsView } from './components/AnalyticsView';
import { ProfileView } from './components/ProfileView';
import { AddExpenseDialog } from './components/AddExpenseDialog';
import { DeleteDialog } from './components/DeleteDialog';
import { prefersReducedMotion, triggerEmberBurst } from './utils/cinematicFx';
import { useColorScheme } from './utils/theme';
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
  { id: 'home', label: 'Dashboard', icon: Home },
  { id: 'expenses', label: 'All Expenses', icon: LayoutGrid },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'profile', label: 'Account & Cards', icon: Wallet },
];

const TAB_ORDER: TabKey[] = ['home', 'expenses', 'analytics', 'profile'];

const pageVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 28,
    scale: 0.985,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -20,
    scale: 0.985,
  }),
};

export default function App() {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const transitionBarRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const { pref, resolved, toggleScheme, setSchemePreference } = useColorScheme();

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [direction, setDirection] = useState(1);

  const navigateToTab = useCallback(
    (nextTab: TabKey) => {
      if (nextTab === activeTab) return;
      const prevIdx = TAB_ORDER.indexOf(activeTab);
      const nextIdx = TAB_ORDER.indexOf(nextTab);
      setDirection(nextIdx >= prevIdx ? 1 : -1);
      setActiveTab(nextTab);

      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, prefersReducedMotion() ? { immediate: true } : { lerp: 0.14 });
      } else {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
      }

      if (transitionBarRef.current && !prefersReducedMotion()) {
        animate(transitionBarRef.current, {
          scaleX: [0, 1],
          opacity: [0.95, 0],
          duration: 460,
          ease: 'outExpo',
        });
      }
    },
    [activeTab]
  );
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalExpensesAmount, setTotalExpensesAmount] = useState('₹0.00');

  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [lastSyncNote, setLastSyncNote] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      lerp: 0.085,
      wheelMultiplier: 0.95,
      anchors: true,
      allowNestedScroll: true,
      prevent: (node) => Boolean(node.closest('dialog')),
    });

    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isAddOpen || Boolean(expenseToDelete)) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isAddOpen, expenseToDelete]);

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
      setLastSyncNote('Synced with DynamoDB');
    } catch (err) {
      console.error('Unable to sync expenses:', err);
      setLastSyncNote('Offline localStorage');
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
    }
  }, [loadExpenses]);

  useEffect(() => {
    const minSplash = new Promise((r) => setTimeout(r, 780));
    Promise.all([initializeUserSession(), minSplash]).then(() => {
      setIsCheckingAuth(false);
    });
  }, [initializeUserSession]);

  // Global Cmd/Ctrl + Space shortcut to focus search bar cleanly
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.code === 'Space') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const handleAuthSuccess = async () => {
    setIsCheckingAuth(true);
    const minSplash = new Promise((r) => setTimeout(r, 650));
    await Promise.all([initializeUserSession(), minSplash]);
    setIsCheckingAuth(false);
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
      syncedToCloud ? 'Synced with DynamoDB' : 'Saved offline'
    );
    triggerEmberBurst(undefined, undefined, syncedToCloud ? 'emerald' : 'orange');
  };

  const handleConfirmDelete = async (id: string) => {
    const { expenses: updated, syncedToCloud } = await removeExpense(id, expenses);
    setExpenses(updated);
    recalculateTotal(updated);
    setLastSyncNote(
      syncedToCloud ? 'Synced with DynamoDB' : 'Saved offline'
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

  const displayHandle = userEmail
    ? `@${userEmail.split('@')[0]}`
    : '@paisa_user';

  return (
    <MotionConfig reducedMotion="user">
      <AmbientBackground scheme={resolved} />
      <AnimatedCursor />

      {/* Top Page-Transition Progress Beam */}
      <div
        ref={transitionBarRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 2.5,
          zIndex: 110,
          transformOrigin: 'left center',
          background: 'linear-gradient(90deg, var(--accent), var(--emerald))',
          opacity: 0,
          pointerEvents: 'none',
        }}
      />

      <AnimatePresence mode="wait">
        {isCheckingAuth ? (
          <SplashLoader key="splash" />
        ) : !isAuthenticated ? (
          <motion.div
            key="auth-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '100%' }}
          >
            <AuthFlow
              initialScreen="login"
              onAuthSuccess={handleAuthSuccess}
              themeToggle={<ThemeToggle resolved={resolved} onToggle={toggleScheme} />}
            />
          </motion.div>
        ) : (
          <motion.div
            key="app-shell"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fintech-shell"
          >
            {/* Compact Left Icon Navigation Rail matching Screenshot */}
            <aside className="icon-rail" aria-label="Primary navigation">
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
                {/* Top Emerald/Orange Hex Brand Emblem */}
                <button
                  type="button"
                  aria-label="Go to Dashboard"
                  onClick={() => navigateToTab('home')}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: 'rgba(43, 212, 136, 0.14)',
                  border: '1px solid rgba(43, 212, 136, 0.35)',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <img
                  src="/favicon.png"
                  alt="Paisa"
                  style={{ width: 26, height: 26, borderRadius: 6 }}
                />
              </button>

              <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      title={item.label}
                      aria-label={item.label}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => navigateToTab(item.id)}
                      style={{
                        position: 'relative',
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        border: 'none',
                        background: active
                          ? 'linear-gradient(135deg, #FF7B29, #F55B14)'
                          : 'transparent',
                        color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                        boxShadow: active
                          ? '0 6px 18px rgba(255, 107, 26, 0.42)'
                          : 'none',
                        transition: 'background 150ms ease, color 150ms ease',
                      }}
                    >
                      <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                    </motion.button>
                  );
                })}

                <button
                  type="button"
                  title="Add Expense"
                  aria-label="Add Expense"
                  onClick={() => setIsAddOpen(true)}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    border: '1px dashed var(--border-strong)',
                    background: 'transparent',
                    color: 'var(--ink-secondary)',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    marginTop: '0.35rem',
                  }}
                >
                  <Plus size={18} />
                </button>
              </nav>
            </div>

            {/* Bottom Utility Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <button
                type="button"
                title="Sync with AWS DynamoDB"
                aria-label="Sync with AWS DynamoDB"
                onClick={() => loadExpenses(currentUserId)}
                className="btn-quiet"
                style={{ width: 40, minHeight: 40, padding: 0, borderRadius: 12 }}
              >
                <RefreshCw
                  size={17}
                  style={{ animation: syncing ? 'spin 0.9s linear infinite' : undefined }}
                />
              </button>

              <button
                type="button"
                title="Sign out"
                aria-label="Sign out"
                onClick={handleLogout}
                className="btn-quiet"
                style={{ width: 40, minHeight: 40, padding: 0, borderRadius: 12 }}
              >
                <LogOut size={17} />
              </button>
            </div>
          </aside>

          {/* Main Dashboard Area */}
          <div className="fintech-main">
            {/* Top Search & Profile Utility Header matching Reference */}
            <header className="topbar-header">
              {/* Mobile Brand Emblem */}
              <div className="mobile-only-brand">
                <button
                  type="button"
                  aria-label="Go to Dashboard"
                  onClick={() => navigateToTab('home')}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: 'rgba(43, 212, 136, 0.14)',
                    border: '1px solid rgba(43, 212, 136, 0.35)',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <img
                    src="/favicon.png"
                    alt="Paisa"
                    style={{ width: 22, height: 22, borderRadius: 5 }}
                  />
                </button>
                <span style={{ fontWeight: 700, fontSize: '0.96rem', letterSpacing: '-0.01em' }}>
                  Paisa
                </span>
              </div>

              {/* Search Bar + Cmd + Space Chip */}
              <search className="topbar-search">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (activeTab !== 'expenses') navigateToTab('expenses');
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.55rem',
                    padding: '0.28rem 0.35rem 0.28rem 0.9rem',
                    borderRadius: 999,
                    background: 'var(--surface-pill)',
                    border: '1px solid var(--border-hairline)',
                    backdropFilter: 'blur(12px)',
                  }}
                >
                  <Search size={16} color="var(--ink-secondary)" aria-hidden="true" />
                  <label htmlFor="global-topbar-search" className="visually-hidden">
                    Search expenses
                  </label>
                  <input
                    ref={searchInputRef}
                    id="global-topbar-search"
                    type="search"
                    placeholder="Search expenses..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      flex: 1,
                      minHeight: 34,
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--ink-primary)',
                      fontSize: '0.92rem',
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                  />
                  <button
                    type="button"
                    className="hide-on-mobile"
                    onClick={() => searchInputRef.current?.focus()}
                    style={{
                      padding: '0.32rem 0.72rem',
                      borderRadius: 999,
                      border: '1px solid var(--border-hairline)',
                      background: 'var(--surface-hover)',
                      color: 'var(--ink-secondary)',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ⌘ + Space
                  </button>
                </form>
              </search>

              {/* Right Utility Buttons & User Profile Pill */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <ThemeToggle resolved={resolved} onToggle={toggleScheme} />

                <button
                  type="button"
                  title={lastSyncNote || 'Sync with DynamoDB'}
                  aria-label="Sync ledger"
                  onClick={() => loadExpenses(currentUserId)}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    border: '1px solid var(--border-hairline)',
                    background: 'var(--surface-pill)',
                    color: 'var(--ink-primary)',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <RefreshCw
                    size={15}
                    style={{ animation: syncing ? 'spin 0.9s linear infinite' : undefined }}
                  />
                </button>

                <button
                  type="button"
                  title={lastSyncNote || 'Cloud sync status'}
                  aria-label="Sync notifications"
                  onClick={() => navigateToTab('profile')}
                  style={{
                    position: 'relative',
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    border: '1px solid var(--border-hairline)',
                    background: 'var(--surface-pill)',
                    color: 'var(--ink-primary)',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Bell size={15} />
                  <span
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 9,
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: lastSyncNote.toLowerCase().includes('offline')
                        ? 'var(--accent)'
                        : 'var(--emerald)',
                    }}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab('profile')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.55rem',
                    padding: '0.24rem 0.65rem 0.24rem 0.28rem',
                    borderRadius: 999,
                    border: '1px solid var(--border-hairline)',
                    background: 'var(--surface-pill)',
                    color: 'var(--ink-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #FF7B29, #B84919)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: '#FFFFFF',
                    }}
                  >
                    {(userName || userEmail || 'U').charAt(0).toUpperCase()}
                  </span>
                  <div style={{ textAlign: 'left', lineHeight: 1.2, minWidth: 0 }}>
                    <p
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        maxWidth: 'clamp(68px, 22vw, 150px)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {userName || 'Account'}
                    </p>
                    <p className="hide-on-mobile" style={{ fontSize: '0.68rem', color: 'var(--ink-secondary)' }}>
                      {displayHandle}
                    </p>
                  </div>
                  <ChevronDown size={13} color="var(--ink-secondary)" />
                </button>
              </div>
            </header>

            {/* Active Workspace View with Directional Cinematic Page Transition */}
            <main style={{ overflowX: 'clip' }}>
              <AnimatePresence mode="popLayout" custom={direction} initial={false}>
                <motion.div
                  key={activeTab}
                  custom={direction}
                  variants={pageVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  {activeTab === 'home' && (
                    <DashboardView
                      userName={userName}
                      expenses={expenses}
                      totalExpensesAmount={totalExpensesAmount}
                      syncing={syncing}
                      lastSyncNote={lastSyncNote}
                      searchQuery={searchQuery}
                      onSyncNow={() => loadExpenses(currentUserId)}
                      onAddExpense={() => setIsAddOpen(true)}
                      onSeeAll={(tab) => navigateToTab(tab)}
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
                      schemePref={pref}
                      onSchemeChange={setSchemePreference}
                      onUpdateUsername={(name) => setUserName(name)}
                      onLogout={handleLogout}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>

          {/* Mobile Bottom Navigation with Quick Add CTA */}
          <nav className="mobile-bar" aria-label="Mobile navigation">
            {NAV_ITEMS.slice(0, 2).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigateToTab(item.id)}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.18rem',
                    minWidth: 52,
                    minHeight: 44,
                    background: 'none',
                    border: 'none',
                    color: active ? 'var(--accent)' : 'var(--ink-secondary)',
                    fontSize: '0.68rem',
                    fontWeight: active ? 700 : 500,
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      style={{
                        position: 'absolute',
                        top: -5,
                        width: 20,
                        height: 2.5,
                        borderRadius: 999,
                        background: 'var(--accent)',
                      }}
                    />
                  )}
                  <Icon size={18} />
                  <span>{item.label.split(' ')[0]}</span>
                </motion.button>
              );
            })}

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              aria-label="Add Expense"
              onClick={() => setIsAddOpen(true)}
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                border: 'none',
                background: 'linear-gradient(135deg, #FF8333, #FF5E14)',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 6px 18px rgba(255, 107, 26, 0.44)',
                cursor: 'pointer',
              }}
            >
              <Plus size={20} strokeWidth={2.4} />
            </motion.button>

            {NAV_ITEMS.slice(2).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigateToTab(item.id)}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.18rem',
                    minWidth: 52,
                    minHeight: 44,
                    background: 'none',
                    border: 'none',
                    color: active ? 'var(--accent)' : 'var(--ink-secondary)',
                    fontSize: '0.68rem',
                    fontWeight: active ? 700 : 500,
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      style={{
                        position: 'absolute',
                        top: -5,
                        width: 20,
                        height: 2.5,
                        borderRadius: 999,
                        background: 'var(--accent)',
                      }}
                    />
                  )}
                  <Icon size={18} />
                  <span>{item.label.split(' ')[0]}</span>
                </motion.button>
              );
            })}
          </nav>

          {/* Modals */}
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
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
