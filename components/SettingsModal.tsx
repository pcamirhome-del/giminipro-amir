import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useConfig } from '../contexts/ConfigContext';
import { X, Loader2, User, Globe, Cloud, LogOut } from 'lucide-react';

interface SettingsModalProps {
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const { t, dir } = useLanguage();
  const { user, login, signup, logout } = useAuth();
  const { config, updateConfig } = useConfig();

  const [activeTab, setActiveTab] = useState<'account' | 'general' | 'cloud'>('account');
  
  // Auth State
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [pass, setPass] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Config State
  const [editAppName, setEditAppName] = useState(config.appName);
  const [editFirebase, setEditFirebase] = useState(config.firebaseConfigString);
  const [editApiKey, setEditApiKey] = useState(config.geminiApiKey);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      if (isLogin) {
        await login(name, pass);
      } else {
        await signup(name, pass);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfigSave = () => {
    updateConfig({
        appName: editAppName,
        firebaseConfigString: editFirebase,
        geminiApiKey: editApiKey
    });
    // Force reload to apply Firebase changes cleanly
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl p-0 rounded-2xl relative shadow-2xl flex flex-col max-h-[90vh]" dir={dir}>
        
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
             <h2 className="text-xl font-bold text-white">{t.settings.title}</h2>
             <button onClick={onClose} className="text-slate-400 hover:text-white">
                <X size={24} />
             </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
            {/* Sidebar Tabs */}
            <div className="w-1/3 border-r border-slate-800 bg-slate-900/50 p-2 space-y-1">
                <button 
                    onClick={() => setActiveTab('account')}
                    className={`w-full text-start p-3 rounded-lg text-sm font-medium flex items-center space-x-3 ${activeTab === 'account' ? 'bg-blue-600/20 text-blue-400' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    <User size={18} className={dir === 'rtl' ? 'ml-2' : 'mr-2'} />
                    {t.settings.tabAccount}
                </button>
                <button 
                    onClick={() => setActiveTab('general')}
                    className={`w-full text-start p-3 rounded-lg text-sm font-medium flex items-center space-x-3 ${activeTab === 'general' ? 'bg-blue-600/20 text-blue-400' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    <Globe size={18} className={dir === 'rtl' ? 'ml-2' : 'mr-2'} />
                    {t.settings.tabGeneral}
                </button>
                <button 
                    onClick={() => setActiveTab('cloud')}
                    className={`w-full text-start p-3 rounded-lg text-sm font-medium flex items-center space-x-3 ${activeTab === 'cloud' ? 'bg-blue-600/20 text-blue-400' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    <Cloud size={18} className={dir === 'rtl' ? 'ml-2' : 'mr-2'} />
                    {t.settings.tabCloud}
                </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-6 overflow-y-auto">
                
                {activeTab === 'account' && (
                    <div>
                        {user ? (
                            <div className="text-center space-y-4 py-8">
                                <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center text-3xl font-bold mx-auto">
                                    {user.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-white">{user.name}</h3>
                                    <p className="text-slate-400">{user.email}</p>
                                    <span className="inline-block mt-2 px-3 py-1 bg-slate-800 rounded-full text-xs text-blue-400 border border-blue-900">
                                        {user.role}
                                    </span>
                                </div>
                                <button 
                                    onClick={() => logout()}
                                    className="px-6 py-2 bg-red-600/20 text-red-400 border border-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-colors flex items-center mx-auto"
                                >
                                    <LogOut size={16} className={dir === 'rtl' ? 'ml-2' : 'mr-2'} />
                                    {t.auth.logout}
                                </button>
                            </div>
                        ) : (
                            <div>
                                <h3 className="text-lg font-bold mb-4">{isLogin ? t.auth.loginTitle : t.auth.signupTitle}</h3>
                                {authError && <div className="mb-4 p-3 bg-red-500/20 text-red-400 rounded-lg text-sm">{authError}</div>}
                                <form onSubmit={handleAuthSubmit} className="space-y-4">
                                    <div>
                                        <label className="block text-sm text-slate-400 mb-1">{t.auth.name}</label>
                                        <input 
                                        type="text" required value={name} onChange={(e) => setName(e.target.value)}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-slate-400 mb-1">{t.auth.password}</label>
                                        <input 
                                        type="password" required value={pass} onChange={(e) => setPass(e.target.value)}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                    <button type="submit" disabled={authLoading}
                                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-bold text-white transition-colors flex justify-center items-center"
                                    >
                                        {authLoading && <Loader2 className="animate-spin mr-2" size={18} />}
                                        {isLogin ? t.auth.loginBtn : t.auth.signupBtn}
                                    </button>
                                </form>
                                <div className="mt-4 text-center">
                                    <button onClick={() => setIsLogin(!isLogin)} className="text-sm text-slate-400 hover:text-blue-400">
                                        {isLogin ? t.auth.switchSignup : t.auth.switchLogin}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'general' && (
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold">{t.settings.tabGeneral}</h3>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">{t.settings.appName}</label>
                            <input 
                                type="text"
                                value={editAppName}
                                onChange={(e) => setEditAppName(e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                        <div className="pt-4">
                             <button onClick={handleConfigSave} className="w-full py-3 bg-green-600 hover:bg-green-700 rounded-lg font-bold text-white">
                                {t.settings.saveReload}
                             </button>
                        </div>
                    </div>
                )}

                {activeTab === 'cloud' && (
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold">{t.settings.tabCloud}</h3>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">{t.settings.apiKey}</label>
                            <input 
                                type="text"
                                value={editApiKey}
                                onChange={(e) => setEditApiKey(e.target.value)}
                                placeholder="AIza..."
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">{t.settings.firebaseConfig}</label>
                            <textarea 
                                value={editFirebase}
                                onChange={(e) => setEditFirebase(e.target.value)}
                                className="w-full h-48 bg-slate-800 border border-slate-700 rounded-lg p-3 text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-xs resize-none"
                            />
                        </div>
                        <div className="pt-4">
                             <button onClick={handleConfigSave} className="w-full py-3 bg-green-600 hover:bg-green-700 rounded-lg font-bold text-white">
                                {t.settings.saveReload}
                             </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;