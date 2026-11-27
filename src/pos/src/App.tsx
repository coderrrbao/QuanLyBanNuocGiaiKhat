'use client';

import { useEffect, useState } from 'react';
import LoginView from './views/LoginView';
import POSView from './views/POSView';
import InventoryView from './views/InventoryView';
import CookingView from './views/CookingView';
import CancellationView from './views/CancellationView';
import RevenueView from './views/RevenueView';
import InvoiceView from './views/InvoiceView';
import RecipeView from './views/RecipeView';
import ShiftCloseModal from './views/ShiftCloseModal';
import { employee } from './lib/api';

type View = 'login' | 'pos' | 'inventory' | 'cooking' | 'cancellation' | 'revenue' | 'invoice' | 'recipes';

export default function App({ initialView = 'login' }: { initialView?: View }) {
  const [view, setView] = useState<View | null>(null);
  const [showShiftClose, setShowShiftClose] = useState(false);

  useEffect(() => {
    const session = employee.getSession();
    if (!session) {
      setView('login');
      return;
    }

    if (!session.shift) {
      employee.logout();
      setView('login');
      return;
    }

    setView(initialView === 'login' ? 'pos' : initialView);
  }, [initialView])

  useEffect(() => {
    if (view && view !== 'login' && !employee.getSession()) {
      setView('login');
    }
  }, [view]);

  const navigate = (v: string) => {
    const nextView = v as View;
    setView(nextView);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', nextView === 'login' ? '/' : `/${nextView}`);
    }
  };

  if (!view) return null;

  return (
    <div className="h-full" style={{ fontFamily: "'Inter', sans-serif" }}>
      {view === 'login' && <LoginView onSuccess={() => setView('pos')} />}

      {view === 'pos' && (
        <POSView
          onNavigate={navigate}
          onLock={() => { employee.logout(); setView('login'); }}
          onEndShift={() => setShowShiftClose(true)}
        />
      )}

      {view === 'inventory' && <InventoryView onBack={() => setView('pos')} />}
      {view === 'cooking' && <CookingView onBack={() => setView('pos')} />}
      {view === 'recipes' && <RecipeView onBack={() => setView('pos')} />}
      {view === 'cancellation' && <CancellationView onBack={() => setView('pos')} />}
      {view === 'revenue' && <RevenueView onBack={() => setView('pos')} />}
      {view === 'invoice' && (
        <InvoiceView
          onNavigate={navigate}
          onLock={() => { employee.logout(); setView('login'); }}
          onEndShift={() => setShowShiftClose(true)}
        />
      )}
      {showShiftClose && (
        <ShiftCloseModal
          onClose={() => setShowShiftClose(false)}
          onConfirm={() => { employee.logout(); setShowShiftClose(false); setView('login'); }}
        />
      )}
    </div>
  );
}
