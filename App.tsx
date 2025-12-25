import React, { useState, useEffect } from 'react';
import { User } from './types';
import * as storage from './services/storage';
import { Dashboard } from './components/Dashboard';
import { EventDetail } from './components/EventDetail';
import { GlobalGiftList } from './components/GlobalGiftList';
import { PeopleList } from './components/PeopleList';
import { Button } from './components/UI';
import { LogOut, Gift, LayoutGrid, List, Users } from 'lucide-react';

type View = 'DASHBOARD' | 'EVENT_DETAIL' | 'ALL_GIFTS' | 'PEOPLE_LIST';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Navigation State
  const [currentView, setCurrentView] = useState<View>('DASHBOARD');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedPersonName, setSelectedPersonName] = useState<string | null>(null);

  useEffect(() => {
    // Check for existing session
    const currentUser = storage.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      // Auto-cleanup old events (30 days after completion)
      storage.cleanupOldEvents(currentUser.id);
    }
    setIsLoading(false);
  }, []);

  const handleLogin = async () => {
    setIsLoading(true);
    const u = await storage.loginMock();
    setUser(u);
    // Cleanup on login as well
    storage.cleanupOldEvents(u.id);
    setIsLoading(false);
  };

  const handleLogout = async () => {
    await storage.logoutMock();
    setUser(null);
    setCurrentView('DASHBOARD');
  };

  const navigateToEvent = (id: string) => {
    setSelectedEventId(id);
    setCurrentView('EVENT_DETAIL');
  };

  const navigateToPerson = (name: string) => {
    setSelectedPersonName(name);
    setCurrentView('PEOPLE_LIST');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-sky-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  // --- LOGIN VIEW ---
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-sky-50 to-pink-50 p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-pink-100 text-pink-600 mb-4">
            <Gift className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">GiftTracker</h1>
          <p className="text-slate-600 font-medium">
            Keep track of your gift ideas, purchases, and giving history for all your special occasions.
          </p>
          
          <div className="pt-4 space-y-3">
            <button 
              onClick={handleLogin}
              className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-bold rounded-md text-white bg-pink-500 hover:bg-pink-600 md:text-lg transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-2.14-.15-2.14z"/>
              </svg>
              Sign in with Google
            </button>
            <p className="text-xs text-slate-400 mt-4">
              * This is a demo. Login simulates authentication using local storage.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- APP LAYOUT ---
  return (
    <div className="min-h-screen bg-sky-50 flex flex-col">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 font-black text-xl text-pink-500 cursor-pointer tracking-tight"
            onClick={() => setCurrentView('DASHBOARD')}
          >
            <Gift className="w-6 h-6" />
            <span className="hidden sm:inline">GiftTracker</span>
          </div>

          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
             <button 
               onClick={() => setCurrentView('DASHBOARD')}
               className={`px-3 py-1.5 rounded-md text-sm font-bold transition-colors flex items-center gap-2 ${currentView === 'DASHBOARD' || currentView === 'EVENT_DETAIL' ? 'bg-white text-pink-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
             >
               <LayoutGrid className="w-4 h-4" />
               <span className="hidden sm:inline">Events</span>
             </button>
             <button 
               onClick={() => {
                 setSelectedPersonName(null); // Clear specific person selection so search resets
                 setCurrentView('PEOPLE_LIST');
               }}
               className={`px-3 py-1.5 rounded-md text-sm font-bold transition-colors flex items-center gap-2 ${currentView === 'PEOPLE_LIST' ? 'bg-white text-pink-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
             >
               <Users className="w-4 h-4" />
               <span className="hidden sm:inline">People</span>
             </button>
             <button 
               onClick={() => setCurrentView('ALL_GIFTS')}
               className={`px-3 py-1.5 rounded-md text-sm font-bold transition-colors flex items-center gap-2 ${currentView === 'ALL_GIFTS' ? 'bg-white text-pink-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
             >
               <List className="w-4 h-4" />
               <span className="hidden sm:inline">All Gifts</span>
             </button>
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2">
              <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full bg-slate-200" />
              <span className="text-sm font-bold text-slate-700">{user.name}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-black transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'DASHBOARD' && (
          <Dashboard user={user} onSelectEvent={navigateToEvent} />
        )}
        {currentView === 'EVENT_DETAIL' && selectedEventId && (
          <EventDetail 
            eventId={selectedEventId} 
            onBack={() => setCurrentView('DASHBOARD')} 
            onSelectPerson={navigateToPerson}
          />
        )}
        {currentView === 'PEOPLE_LIST' && (
          <PeopleList 
            user={user} 
            onSelectEvent={navigateToEvent} 
            initialPersonName={selectedPersonName}
          />
        )}
        {currentView === 'ALL_GIFTS' && (
          <GlobalGiftList user={user} onSelectEvent={navigateToEvent} onSelectPerson={navigateToPerson} />
        )}
      </main>
    </div>
  );
};

export default App;