import React, { useState, useEffect } from 'react';
import { BookOpen, Mic, MessageSquare, Clapperboard, Menu, Languages, Settings, LogOut, User as UserIcon, Shield, Wifi } from 'lucide-react';
import { AppMode, AppUser } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useConfig } from '../contexts/ConfigContext';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

interface SidebarProps {
  currentMode: AppMode;
  setMode: (mode: AppMode) => void;
  isOpen: boolean;
  toggle: () => void;
  onOpenAuth: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentMode, setMode, isOpen, toggle, onOpenAuth }) => {
  const { t, language, setLanguage, dir } = useLanguage();
  const { user, logout } = useAuth();
  const { config } = useConfig();
  const [onlineUsers, setOnlineUsers] = useState<AppUser[]>([]);

  useEffect(() => {
    if (user?.role === 'admin') {
        const q = query(collection(db, 'users'), where('isOnline', '==', true));
        const unsubscribe = onSnapshot(q, (snap) => {
            const users = snap.docs.map(d => d.data() as AppUser);
            setOnlineUsers(users);
        });
        return () => unsubscribe();
    }
  }, [user]);
  
  const items = [
    { mode: AppMode.NOTEBOOK, label: t.sidebar.notebook, icon: BookOpen, desc: t.sidebar.notebookDesc },
    { mode: AppMode.LIVE, label: t.sidebar.live, icon: Mic, desc: t.sidebar.liveDesc },
    { mode: AppMode.CHAT, label: t.sidebar.chat, icon: MessageSquare, desc: t.sidebar.chatDesc },
    { mode: AppMode.STUDIO, label: t.sidebar.studio, icon: Clapperboard, desc: t.sidebar.studioDesc },
  ];

  if (user?.role === 'admin') {
      items.push({ mode: AppMode.ADMIN, label: t.sidebar.admin, icon: Shield, desc: t.sidebar.adminDesc });
  }

  return (
    <>
      {/* Mobile Toggle */}
      <button 
        onClick={toggle}
        className={`fixed top-4 z-50 p-2 bg-slate-800 rounded-md md:hidden text-white ${dir === 'rtl' ? 'right-4' : 'left-4'}`}
      >
        <Menu size={24} />
      </button>

      {/* Sidebar */}
      <div className={`fixed inset-y-0 z-40 w-64 bg-slate-900 border-slate-800 transform transition-transform duration-300 ease-in-out flex flex-col shadow-2xl
        ${dir === 'rtl' ? 'right-0 border-l' : 'left-0 border-r'} 
        ${isOpen ? 'translate-x-0' : (dir === 'rtl' ? 'translate-x-full' : '-translate-x-full')} 
        md:translate-x-0`}>
        
        <div className="p-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm">
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent break-words">
            {config.appName}
          </h1>
          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-widest">{t.sidebar.footer}</p>
        </div>

        {/* Auth Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-800/30">
            {user ? (
                <div className="flex items-center w-full">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-sm font-bold shadow-lg mr-3 border border-blue-400/20">
                        {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate text-white">{user.name}</div>
                        <div className="text-[10px] text-slate-400 truncate flex items-center">
                            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${user.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`}></span>
                            {user.role === 'admin' ? 'Administrator' : 'User'}
                        </div>
                    </div>
                    <button onClick={onOpenAuth} className="text-slate-400 hover:text-white transition-colors p-1.5 hover:bg-slate-700 rounded-md">
                        <Settings size={16} />
                    </button>
                </div>
            ) : (
                <button 
                    onClick={onOpenAuth}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm flex items-center justify-center font-medium transition-all shadow-lg shadow-blue-900/20"
                >
                    <UserIcon size={16} className={dir === 'rtl' ? 'ml-2' : 'mr-2'} />
                    Login / Register
                </button>
            )}
        </div>

        <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
          {items.map((item) => (
            <button
              key={item.mode}
              onClick={() => { setMode(item.mode); if (window.innerWidth < 768) toggle(); }}
              className={`w-full flex items-center p-3 rounded-xl transition-all duration-200 group ${
                currentMode === item.mode 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <item.icon size={20} className={`${dir === 'rtl' ? 'ml-3' : 'mr-3'} ${currentMode === item.mode ? 'text-white' : 'text-slate-500 group-hover:text-white'}`} />
              <div className={`text-${dir === 'rtl' ? 'right' : 'left'}`}>
                <div className="font-semibold text-sm">{item.label}</div>
                <div className={`text-[10px] ${currentMode === item.mode ? 'text-blue-200' : 'text-slate-600 group-hover:text-slate-400'}`}>{item.desc}</div>
              </div>
            </button>
          ))}
        </nav>
        
        {/* Admin Online Users List - Pinned to bottom if admin */}
        {user?.role === 'admin' && (
            <div className="p-4 border-t border-slate-800 bg-slate-950/50 backdrop-blur-md">
                <div className="flex items-center justify-between mb-3">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center">
                        <Wifi size={10} className="mr-1.5" />
                        {t.sidebar.onlineUsers}
                    </div>
                    <span className="bg-emerald-500/10 text-emerald-400 text-[9px] px-1.5 py-0.5 rounded border border-emerald-500/20">
                        {onlineUsers.length} Active
                    </span>
                </div>
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
                    {onlineUsers.length > 0 ? onlineUsers.map(u => (
                        <div key={u.uid} className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800/50 group transition-colors">
                            <div className="flex items-center min-w-0">
                                <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-[9px] text-slate-300 font-bold mr-2 border border-slate-600">
                                    {u.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="text-xs text-slate-300 truncate max-w-[100px]">{u.name}</span>
                            </div>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>
                        </div>
                    )) : (
                        <div className="text-[10px] text-slate-600 italic text-center py-2">No other users online</div>
                    )}
                </div>
            </div>
        )}

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            className="w-full flex items-center justify-center p-2.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors text-xs font-bold border border-slate-700 hover:border-slate-600"
          >
            <Languages size={16} className={dir === 'rtl' ? 'ml-2' : 'mr-2'} />
            {t.sidebar.toggle}
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;