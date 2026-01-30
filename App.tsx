import React, { useState } from 'react';
import { HashRouter as Router } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Notebook from './views/Notebook';
import Live from './views/Live';
import Chat from './views/Chat';
import Studio from './views/Studio';
import AdminDashboard from './views/AdminDashboard';
import SettingsModal from './components/SettingsModal';
import { AppMode } from './types';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ConfigProvider } from './contexts/ConfigContext';
import { Settings } from 'lucide-react';

const AppContent: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.NOTEBOOK);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { dir } = useLanguage();
  const { user } = useAuth();

  const renderContent = () => {
    switch (mode) {
      case AppMode.NOTEBOOK: return <Notebook />;
      case AppMode.LIVE: return <Live />;
      case AppMode.CHAT: return <Chat />;
      case AppMode.STUDIO: return <Studio />;
      case AppMode.ADMIN: 
          return user?.role === 'admin' ? <AdminDashboard /> : <div className="p-10 text-center">Access Denied</div>;
      default: return <Notebook />;
    }
  };

  return (
    <Router>
      <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden" dir={dir}>
        <Sidebar 
          currentMode={mode} 
          setMode={setMode} 
          isOpen={sidebarOpen}
          toggle={() => setSidebarOpen(!sidebarOpen)}
          onOpenAuth={() => setSettingsOpen(true)}
        />
        
        <main 
          className={`flex-1 transition-all duration-300 h-full relative ${
            dir === 'rtl' 
              ? (sidebarOpen ? 'mr-0 md:mr-64' : 'mr-0 md:mr-64') 
              : (sidebarOpen ? 'ml-0 md:ml-64' : 'ml-0 md:ml-64')
          }`}
        >
            {/* Top Gear Icon (Always visible now per request, or only if needed. Sidebar has it, but this is quick access) */}
            <button 
                onClick={() => setSettingsOpen(true)}
                className={`absolute top-4 z-50 p-2 bg-slate-800/80 backdrop-blur rounded-full hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shadow-lg ${dir === 'rtl' ? 'left-4' : 'right-4'}`}
            >
                <Settings size={20} />
            </button>

            {/* The main content area */}
            <div className="h-full w-full overflow-hidden relative">
                 {renderContent()}
            </div>
        </main>
        
        {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      </div>
    </Router>
  );
};

const App: React.FC = () => {
  return (
    <ConfigProvider>
      <AuthProvider>
          <LanguageProvider>
             <AppContent />
          </LanguageProvider>
      </AuthProvider>
    </ConfigProvider>
  );
};

export default App;