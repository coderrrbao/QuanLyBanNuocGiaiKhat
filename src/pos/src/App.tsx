import { useState } from 'react';
import LoginView from './views/LoginView';
import POSView from './views/POSView';
import InventoryView from './views/InventoryView';
import CookingView from './views/CookingView';
import CancellationView from './views/CancellationView';
import RevenueView from './views/RevenueView';
import InvoiceView from './views/InvoiceView';
import ShiftCloseModal from './views/ShiftCloseModal';

type View = 'login' | 'pos' | 'inventory' | 'cooking' | 'cancellation' | 'revenue' | 'invoice';

export default function App() {
  const [view, setView] = useState<View>('login');
  const [showShiftClose, setShowShiftClose] = useState(false);

  const navigate = (v: string) => setView(v as View);

  return (
    <div className="h-full" style={{ fontFamily: "'Nunito', sans-serif" }}>
      {view === 'login' && <LoginView onSuccess={() => setView('pos')} />}

      {view === 'pos' && (
        <>
          <POSView
            onNavigate={navigate}
            onLock={() => setView('login')}
          />
          {/* Shift close trigger: accessible from POS top bar via key combo or button — adding it as floating badge */}
          <button
            onClick={() => setShowShiftClose(true)}
            className="fixed bottom-5 right-5 px-4 py-2 rounded-xl text-xs font-bold z-40 shadow-lg"
            style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.35)', color: '#10B981' }}>
            📋 Kết ca
          </button>
          {showShiftClose && (
            <ShiftCloseModal
              onClose={() => setShowShiftClose(false)}
              onConfirm={() => { setShowShiftClose(false); setView('login'); }}
            />
          )}
        </>
      )}

      {view === 'inventory' && <InventoryView onBack={() => setView('pos')} />}
      {view === 'cooking' && <CookingView onBack={() => setView('pos')} />}
      {view === 'cancellation' && <CancellationView onBack={() => setView('pos')} />}
      {view === 'revenue' && <RevenueView onBack={() => setView('pos')} />}
      {view === 'invoice' && <InvoiceView onBack={() => setView('pos')} />}
    </div>
  );
}
