import React, { useState, useRef, useEffect } from 'react';
import { Send, MapPin, Search, Bot, User, Globe, Map as MapIcon, Loader2 } from 'lucide-react';
import { chatWithGrounding } from '../services/gemini';
import { ChatMessage } from '../types';
import ReactMarkdown from 'react-markdown';
import { useLanguage } from '../contexts/LanguageContext';

const Chat: React.FC = () => {
  const { t, dir } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useSearch, setUseSearch] = useState(true);
  const [useMaps, setUseMaps] = useState(false);
  
  // Set initial message on load or language change if empty
  useEffect(() => {
    if (messages.length === 0) {
        setMessages([{ id: '1', role: 'model', text: t.chat.initial, timestamp: Date.now() }]);
    }
  }, [t.chat.initial]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
        const history = messages.map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
        }));

        const response = await chatWithGrounding(history, userMsg.text, { search: useSearch, maps: useMaps });
        
        const botMsg: ChatMessage = {
            id: (Date.now() + 1).toString(),
            role: 'model',
            text: response.text || "I couldn't generate a response.",
            timestamp: Date.now(),
            grounding: response.grounding
        };

        setMessages(prev => [...prev, botMsg]);
    } catch (e) {
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Sorry, I encountered an error.", timestamp: Date.now() }]);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/95 sticky top-0 z-20">
          <div className="flex items-center space-x-2">
            <Bot className="text-blue-400" />
            <span className="font-bold text-lg">{t.chat.title}</span>
          </div>
          <div className="flex space-x-2">
             <button 
                onClick={() => setUseSearch(!useSearch)}
                className={`p-2 rounded-lg flex items-center space-x-1 text-xs font-medium border transition-colors ${
                    useSearch ? 'bg-blue-600/20 border-blue-600 text-blue-400' : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
             >
                <Search size={14} />
                <span>{t.chat.search}</span>
             </button>
             <button 
                onClick={() => setUseMaps(!useMaps)}
                className={`p-2 rounded-lg flex items-center space-x-1 text-xs font-medium border transition-colors ${
                    useMaps ? 'bg-green-600/20 border-green-600 text-green-400' : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
             >
                <MapPin size={14} />
                <span>{t.chat.maps}</span>
             </button>
          </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((msg) => (
            <div key={msg.id} className={`flex ${
                (msg.role === 'user' && dir === 'ltr') || (msg.role !== 'user' && dir === 'rtl') 
                ? 'justify-end' 
                : 'justify-start'
            }`}>
                <div className={`max-w-[85%] lg:max-w-[70%] space-y-2`}>
                    <div className={`p-4 rounded-2xl ${
                        msg.role === 'user' 
                        ? `bg-blue-600 text-white ${dir === 'ltr' ? 'rounded-br-none' : 'rounded-bl-none'}` 
                        : `bg-slate-800 text-slate-200 border border-slate-700 ${dir === 'ltr' ? 'rounded-bl-none' : 'rounded-br-none'}`
                    }`}>
                        <ReactMarkdown className="prose prose-invert prose-sm">
                            {msg.text}
                        </ReactMarkdown>
                    </div>

                    {msg.grounding && (
                        <div className="flex flex-wrap gap-2">
                            {msg.grounding.search?.map((g, i) => (
                                <a key={i} href={g.url} target="_blank" rel="noreferrer" 
                                   className="flex items-center space-x-1 bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-xs hover:bg-slate-700 transition-colors text-blue-400">
                                    <Globe size={10} />
                                    <span className="truncate max-w-[150px]">{g.title}</span>
                                </a>
                            ))}
                            {msg.grounding.maps?.map((g, i) => (
                                <a key={i} href={g.url} target="_blank" rel="noreferrer" 
                                   className="flex items-center space-x-1 bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-xs hover:bg-slate-700 transition-colors text-green-400">
                                    <MapIcon size={10} />
                                    <span className="truncate max-w-[150px]">{g.title}</span>
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        ))}
        {isLoading && (
            <div className={`flex ${dir === 'rtl' ? 'justify-end' : 'justify-start'}`}>
                <div className={`bg-slate-800 p-4 rounded-2xl border border-slate-700 flex items-center space-x-2 ${dir === 'ltr' ? 'rounded-bl-none' : 'rounded-br-none'}`}>
                    <Loader2 className="animate-spin text-blue-500" size={16} />
                    <span className="text-xs text-slate-400">{t.chat.thinking}</span>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-slate-900 border-t border-slate-800">
         <div className="max-w-4xl mx-auto relative">
             <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={t.chat.placeholder}
                className={`w-full bg-slate-800 border border-slate-700 text-white rounded-full py-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none shadow-lg
                    ${dir === 'rtl' ? 'pl-14 pr-6' : 'pl-6 pr-14'}
                `}
             />
             <button 
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className={`absolute top-2 p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors ${dir === 'rtl' ? 'left-2' : 'right-2'}`}
             >
                 <Send size={20} className={dir === 'rtl' ? 'rotate-180' : ''}/>
             </button>
         </div>
      </div>
    </div>
  );
};

export default Chat;