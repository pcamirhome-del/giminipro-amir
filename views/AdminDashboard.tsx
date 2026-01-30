import React, { useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { collection, getDocs, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { AppUser, UserUpload } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { User, Image, FileVideo, Download, X, Search, Calendar, HardDrive } from 'lucide-react';

const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<AppUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<AppUser | null>(null);
  const [uploads, setUploads] = useState<UserUpload[]>([]);
  const [previewFile, setPreviewFile] = useState<UserUpload | null>(null);
  const { t, dir } = useLanguage();

  useEffect(() => {
    // Real-time listener for users
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
        const u = snapshot.docs.map(d => d.data() as AppUser);
        setUsers(u);
        setFilteredUsers(u);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredUsers(users);
    } else {
      setFilteredUsers(users.filter(u => 
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
      ));
    }
  }, [searchQuery, users]);

  const loadUploads = async (user: AppUser) => {
    setSelectedUser(user);
    setUploads([]); // clear previous
    try {
      const q = query(collection(db, 'uploads'), where('userId', '==', user.uid), orderBy('timestamp', 'desc'));
      const snap = await getDocs(q);
      setUploads(snap.docs.map(d => ({ id: d.id, ...d.data() } as UserUpload)));
    } catch (error) {
      console.error("Error fetching uploads:", error);
    }
  };

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString() + ' ' + new Date(ts).toLocaleTimeString();
  };

  return (
    <div className="p-6 h-full flex flex-col bg-slate-950">
      <div className="flex justify-between items-center mb-6">
         <h2 className="text-3xl font-bold text-white flex items-center gap-3">
            <HardDrive className="text-blue-500" />
            {t.admin.title}
         </h2>
      </div>
      
      {/* Modal for Full Source View */}
      {previewFile && (
        <div className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4">
             <button 
                onClick={() => setPreviewFile(null)} 
                className="absolute top-6 right-6 bg-slate-800 text-slate-200 p-3 rounded-full hover:bg-slate-700 hover:text-white transition-all shadow-lg border border-slate-700"
             >
                <X size={28} />
             </button>
             
             <div className="max-w-6xl w-full max-h-[80vh] flex items-center justify-center mb-6">
                 {previewFile.type === 'image' ? (
                     <img 
                        src={previewFile.fileUrl} 
                        alt="Original Source" 
                        className="max-w-full max-h-full object-contain shadow-2xl rounded-md" 
                     />
                 ) : (
                     <video 
                        src={previewFile.fileUrl} 
                        controls 
                        autoPlay
                        className="max-w-full max-h-[80vh] shadow-2xl rounded-md bg-black" 
                     />
                 )}
             </div>

             <div className="bg-slate-900/80 backdrop-blur border border-slate-800 p-4 rounded-2xl flex items-center space-x-6 shadow-2xl">
                 <div className="flex flex-col">
                    <span className="text-white font-medium text-sm">{previewFile.fileName}</span>
                    <span className="text-slate-400 text-xs">{formatDate(previewFile.timestamp)}</span>
                 </div>
                 <div className="h-8 w-px bg-slate-700 mx-2"></div>
                 <a 
                   href={previewFile.fileUrl} 
                   download={previewFile.fileName}
                   target="_blank"
                   rel="noreferrer"
                   className="bg-blue-600 text-white px-6 py-3 rounded-xl flex items-center font-bold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-blue-600/20"
                 >
                    <Download size={18} className="mr-2"/> Download Original
                 </a>
             </div>
        </div>
      )}

      <div className="flex-1 flex gap-6 overflow-hidden">
        {/* User List Sidebar */}
        <div className="w-80 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col shadow-xl">
            <div className="p-4 border-b border-slate-800 space-y-3">
                <div className="font-bold text-slate-300 text-sm uppercase tracking-wider">{t.admin.users}</div>
                <div className="relative">
                    <Search className={`absolute top-2.5 text-slate-500 w-4 h-4 ${dir === 'rtl' ? 'left-3' : 'right-3'}`} />
                    <input 
                        type="text" 
                        placeholder="Search users..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2 px-3 text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filteredUsers.map(u => (
                    <button 
                        key={u.uid}
                        onClick={() => loadUploads(u)}
                        className={`w-full p-3 rounded-xl flex items-center space-x-3 transition-all ${
                            selectedUser?.uid === u.uid 
                            ? 'bg-blue-600/20 border border-blue-600/50' 
                            : 'hover:bg-slate-800 border border-transparent'
                        }`}
                    >
                        <div className="relative">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shadow-inner ${
                                selectedUser?.uid === u.uid ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                            }`}>
                                {u.name.charAt(0).toUpperCase()}
                            </div>
                            {u.isOnline && (
                                <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-slate-900 shadow-sm animate-pulse"></div>
                            )}
                        </div>
                        <div className={`flex-1 min-w-0 text-${dir === 'rtl' ? 'right' : 'left'}`}>
                            <div className={`font-medium truncate ${selectedUser?.uid === u.uid ? 'text-blue-400' : 'text-slate-200'}`}>
                                {u.name}
                            </div>
                            <div className="text-xs text-slate-500 truncate">{u.role}</div>
                        </div>
                    </button>
                ))}
            </div>
        </div>

        {/* Media Gallery Area */}
        <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col shadow-xl overflow-hidden">
             {selectedUser ? (
                 <>
                    <div className="p-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur flex justify-between items-center">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-lg font-bold text-white shadow-lg">
                                {selectedUser.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h3 className="font-bold text-xl text-white">{selectedUser.name}</h3>
                                <p className="text-sm text-slate-400 flex items-center gap-2">
                                    {selectedUser.email}
                                    <span className="w-1 h-1 bg-slate-600 rounded-full"></span>
                                    <span className={selectedUser.isOnline ? "text-emerald-400" : "text-slate-500"}>
                                        {selectedUser.isOnline ? "Online Now" : "Offline"}
                                    </span>
                                </p>
                            </div>
                        </div>
                        <div className="bg-slate-800 px-4 py-2 rounded-lg border border-slate-700">
                            <span className="text-slate-400 text-sm">Total Uploads: </span>
                            <span className="text-white font-bold ml-1">{uploads.length}</span>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 bg-slate-950/30">
                        {uploads.length > 0 ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                                {uploads.map(file => (
                                    <div 
                                        key={file.id} 
                                        onClick={() => setPreviewFile(file)}
                                        className="group relative aspect-square bg-slate-800 rounded-xl overflow-hidden border border-slate-700 cursor-pointer shadow-md hover:shadow-xl hover:border-blue-500/50 transition-all duration-300"
                                    >
                                        {file.type === 'image' ? (
                                            <img src={file.fileUrl} alt={file.fileName} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-600 group-hover:text-blue-400 bg-slate-900">
                                                <FileVideo size={40} strokeWidth={1.5} />
                                            </div>
                                        )}
                                        
                                        {/* Overlay */}
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3">
                                            <p className="text-white text-xs font-medium truncate mb-1">{file.fileName}</p>
                                            <div className="flex justify-between items-center text-[10px] text-slate-300">
                                                <span>{new Date(file.timestamp).toLocaleDateString()}</span>
                                                <span className="bg-blue-600 px-1.5 py-0.5 rounded text-white">ORIGINAL</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-50">
                                <HardDrive size={64} strokeWidth={1} className="mb-4" />
                                <p className="text-lg">No uploaded files found for this user.</p>
                            </div>
                        )}
                    </div>
                 </>
             ) : (
                 <div className="h-full flex flex-col items-center justify-center text-slate-500">
                     <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-4 shadow-inner">
                        <User size={32} />
                     </div>
                     <p className="text-lg font-medium">Select a user to view their original uploads.</p>
                     <p className="text-sm opacity-60">Admin Dashboard Mode</p>
                 </div>
             )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;