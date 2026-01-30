import React, { useState, useRef } from 'react';
import { FileText, Play, Pause, Image as ImageIcon, Sparkles, Loader2, Volume2, Mic } from 'lucide-react';
import { generatePodcastScript, generatePodcastAudio, generateVisualIdeas, generateImage } from '../services/gemini';
import { PodcastScriptLine, VisualIdea } from '../types';
import { base64ToArrayBuffer } from '../utils/audioUtils';
import { useLanguage } from '../contexts/LanguageContext';

const Notebook: React.FC = () => {
  const { t, dir } = useLanguage();
  const [text, setText] = useState('');
  const [activeTab, setActiveTab] = useState<'source' | 'podcast' | 'visuals'>('source');
  const [isProcessing, setIsProcessing] = useState(false);
  const [script, setScript] = useState<PodcastScriptLine[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [visualIdeas, setVisualIdeas] = useState<VisualIdea[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) setText(ev.target.result as string);
    };
    reader.readAsText(file);
  };

  const generatePodcast = async () => {
    if (!text.trim()) return;
    setIsProcessing(true);
    setActiveTab('podcast');
    try {
      const generatedScript = await generatePodcastScript(text);
      setScript(generatedScript);
      const rawAudio = await generatePodcastAudio(generatedScript);
      const audioBuffer = base64ToArrayBuffer(rawAudio);
      const blob = new Blob([audioBuffer], { type: 'audio/mp3' }); 
      const url = `data:audio/mp3;base64,${rawAudio}`;
      setAudioUrl(url);
    } catch (e) {
      alert("Error generating podcast. See console.");
    } finally {
      setIsProcessing(false);
    }
  };

  const generateVisuals = async () => {
    if (!text.trim()) return;
    setIsProcessing(true);
    setActiveTab('visuals');
    try {
      const ideas = await generateVisualIdeas(text);
      setVisualIdeas(ideas);
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const generateIdeaImage = async (index: number) => {
    const ideas = [...visualIdeas];
    ideas[index].isLoadingImage = true;
    setVisualIdeas(ideas);
    try {
        const url = await generateImage(ideas[index].title + " - " + ideas[index].description, '1K');
        ideas[index].imageUrl = url;
    } catch (e) {
        console.error(e);
    } finally {
        ideas[index].isLoadingImage = false;
        setVisualIdeas([...ideas]);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">{t.notebook.title}</h2>
        <div className="flex space-x-2 bg-slate-800 p-1 rounded-lg">
          {(['source', 'podcast', 'visuals'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-md capitalize text-sm font-medium transition-colors ${
                activeTab === tab ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.notebook.tabs[tab]}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'source' && (
        <div className="flex-1 flex flex-col space-y-4">
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-sm">
             <label className="block text-sm font-medium text-slate-400 mb-2">{t.notebook.uploadLabel}</label>
             <div className="flex items-center space-x-4 mb-4">
                <input 
                    type="file" 
                    accept=".txt,.md,.json"
                    onChange={handleFileUpload}
                    className={`block w-full text-sm text-slate-400
                      file:py-2 file:px-4
                      file:rounded-full file:border-0
                      file:text-sm file:font-semibold
                      file:bg-blue-600 file:text-white
                      hover:file:bg-blue-700
                      ${dir === 'rtl' ? 'file:ml-4' : 'file:mr-4'}
                    `}
                />
             </div>
             <textarea 
                className="w-full h-96 bg-slate-900 border border-slate-700 rounded-lg p-4 text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                placeholder={t.notebook.placeholder}
                value={text}
                onChange={(e) => setText(e.target.value)}
             />
          </div>
          <div className="flex space-x-4">
            <button 
                onClick={generatePodcast}
                disabled={isProcessing || !text}
                className="flex-1 py-4 bg-gradient-to-r from-pink-500 to-rose-500 rounded-xl font-bold text-lg hover:opacity-90 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
                {isProcessing ? <Loader2 className="animate-spin"/> : <Mic />}
                <span>{t.notebook.genAudio}</span>
            </button>
            <button 
                onClick={generateVisuals}
                disabled={isProcessing || !text}
                className="flex-1 py-4 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl font-bold text-lg hover:opacity-90 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
                {isProcessing ? <Loader2 className="animate-spin"/> : <ImageIcon />}
                <span>{t.notebook.genVisuals}</span>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'podcast' && (
        <div className="flex-1 bg-slate-800 rounded-xl border border-slate-700 overflow-hidden flex flex-col">
            {isProcessing ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                    <Loader2 className="w-12 h-12 animate-spin mb-4 text-blue-500" />
                    <p>{t.notebook.processing}</p>
                </div>
            ) : script.length > 0 ? (
                <>
                    <div className="p-4 bg-slate-900 border-b border-slate-700 flex items-center justify-between sticky top-0 z-10">
                        <div className="flex items-center space-x-4">
                            <button 
                                onClick={() => {
                                    if(audioRef.current) {
                                        if(isPlaying) audioRef.current.pause();
                                        else audioRef.current.play();
                                        setIsPlaying(!isPlaying);
                                    }
                                }}
                                className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform"
                            >
                                {isPlaying ? <Pause fill="black" /> : <Play fill="black" className={dir === 'rtl' ? 'ml-0 mr-1' : 'ml-1'}/>}
                            </button>
                            <div className={dir === 'rtl' ? 'mr-4' : 'ml-0'}>
                                <h3 className="font-bold text-white">{t.notebook.playing}</h3>
                                <p className="text-xs text-slate-400">{t.notebook.generatedBy}</p>
                            </div>
                        </div>
                        {audioUrl && (
                            <audio 
                                ref={audioRef} 
                                src={audioUrl} 
                                onEnded={() => setIsPlaying(false)}
                                onPause={() => setIsPlaying(false)}
                                onPlay={() => setIsPlaying(true)}
                                className="hidden" 
                            />
                        )}
                    </div>
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {script.map((line, i) => (
                            <div key={i} className={`flex ${
                                (line.speaker === 'Host A' && dir === 'ltr') || (line.speaker !== 'Host A' && dir === 'rtl')
                                ? 'justify-start' 
                                : 'justify-end'
                            }`}>
                                <div className={`max-w-[80%] rounded-2xl p-4 ${
                                    (line.speaker === 'Host A') 
                                        ? `bg-slate-700 ${dir === 'ltr' ? 'rounded-tl-none' : 'rounded-tr-none'}`
                                        : `bg-blue-900/40 ${dir === 'ltr' ? 'rounded-tr-none' : 'rounded-tl-none'}`
                                }`}>
                                    <div className="text-xs font-bold text-slate-400 mb-1">{line.speaker}</div>
                                    <p className="text-slate-200 leading-relaxed">{line.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            ) : (
                <div className="p-10 text-center text-slate-500">{t.notebook.emptyPodcast}</div>
            )}
        </div>
      )}

      {activeTab === 'visuals' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
             {visualIdeas.map((idea, idx) => (
                 <div key={idx} className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 flex flex-col">
                     <div className="aspect-square bg-slate-900 relative group">
                        {idea.imageUrl ? (
                            <img src={idea.imageUrl} alt={idea.title} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 p-6 text-center">
                                <Sparkles className="w-8 h-8 mb-2 opacity-50" />
                                <p className="text-sm">{idea.description}</p>
                            </div>
                        )}
                        
                        {!idea.imageUrl && (
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <button 
                                    onClick={() => generateIdeaImage(idx)}
                                    disabled={idea.isLoadingImage}
                                    className="bg-white text-black px-4 py-2 rounded-full font-bold text-sm flex items-center"
                                >
                                    {idea.isLoadingImage ? <Loader2 className="animate-spin mr-2 h-4 w-4"/> : <Sparkles className="mr-2 h-4 w-4"/>}
                                    {t.notebook.renderImage}
                                </button>
                            </div>
                        )}
                     </div>
                     <div className="p-4 bg-slate-800">
                         <h3 className="font-bold text-lg mb-1">{idea.title}</h3>
                         <p className="text-xs text-slate-400 line-clamp-2">{idea.description}</p>
                     </div>
                 </div>
             ))}
             {visualIdeas.length === 0 && !isProcessing && (
                <div className="col-span-full text-center text-slate-500 py-20">{t.notebook.emptyVisuals}</div>
             )}
        </div>
      )}
    </div>
  );
};

export default Notebook;