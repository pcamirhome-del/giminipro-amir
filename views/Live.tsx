import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Radio } from 'lucide-react';
import { getLiveClient, getModelName } from '../services/gemini';
import { LiveServerMessage, Modality } from '@google/genai';
import { float32ToInt16, base64ToArrayBuffer, decodeAudioData } from '../utils/audioUtils';
import { useLanguage } from '../contexts/LanguageContext';

const Live: React.FC = () => {
  const { t } = useLanguage();
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState(t.live.disconnected);
  const [volume, setVolume] = useState(0);

  // Refs for audio handling to avoid re-renders closing streams
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<any>(null);

  const startSession = async () => {
    try {
      setStatus(t.live.connecting);
      
      inputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const liveClient = getLiveClient();

      const sessionPromise = liveClient.connect({
        model: getModelName('live'),
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: "You are a helpful, witty, and concise AI assistant.",
        },
        callbacks: {
          onopen: () => {
            setStatus(t.live.connected);
            setIsActive(true);
            
            if (!inputContextRef.current) return;
            const inputCtx = inputContextRef.current;
            
            const source = inputCtx.createMediaStreamSource(stream);
            sourceRef.current = source;
            
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;
            
            processor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                let sum = 0;
                for(let i=0; i<inputData.length; i+=50) sum += Math.abs(inputData[i]);
                setVolume(Math.min(100, (sum / (inputData.length/50)) * 500));

                const pcm16 = float32ToInt16(inputData);
                const pcmBlob = {
                    data: btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer))),
                    mimeType: 'audio/pcm;rate=16000'
                };
                
                sessionPromise.then(session => {
                    session.sendRealtimeInput({ media: pcmBlob });
                });
            };
            
            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && audioContextRef.current) {
               const ctx = audioContextRef.current;
               const nextTime = nextStartTimeRef.current;
               const startTime = Math.max(nextTime, ctx.currentTime);
               
               try {
                 const audioBuffer = await decodeAudioData(
                     new Uint8Array(base64ToArrayBuffer(base64Audio)), 
                     ctx
                 );
                 const source = ctx.createBufferSource();
                 source.buffer = audioBuffer;
                 source.connect(ctx.destination);
                 source.start(startTime);
                 nextStartTimeRef.current = startTime + audioBuffer.duration;
               } catch (err) {
                   console.error("Audio Decode Error", err);
               }
            }
          },
          onclose: () => {
            setStatus(t.live.disconnected);
            cleanup();
          },
          onerror: (err) => {
            console.error(err);
            setStatus(t.live.error);
            cleanup();
          }
        }
      });
      sessionRef.current = sessionPromise;

    } catch (e) {
      console.error("Connection Failed", e);
      setStatus(t.live.error);
      cleanup();
    }
  };

  const cleanup = () => {
    setIsActive(false);
    if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
    }
    if (sourceRef.current) sourceRef.current.disconnect();
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (inputContextRef.current) inputContextRef.current.close();
    if (audioContextRef.current) audioContextRef.current.close();
    
    processorRef.current = null;
    sourceRef.current = null;
    streamRef.current = null;
    nextStartTimeRef.current = 0;
    setVolume(0);
    setStatus(t.live.disconnected);
  };

  useEffect(() => {
    return () => cleanup();
  }, []);

  return (
    <div className="h-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900">
       {isActive && (
           <div 
             className="absolute w-96 h-96 bg-blue-500/20 rounded-full blur-3xl transition-all duration-75"
             style={{ transform: `scale(${1 + volume/50})` }}
           />
       )}
       
       <div className="z-10 flex flex-col items-center space-y-8">
         <div className="relative">
             <div className={`w-40 h-40 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${
                 isActive ? 'border-blue-400 bg-blue-500/10 shadow-[0_0_50px_rgba(59,130,246,0.5)]' : 'border-slate-700 bg-slate-800'
             }`}>
                {isActive ? <Radio className="w-16 h-16 text-blue-400 animate-pulse" /> : <MicOff className="w-16 h-16 text-slate-500" />}
             </div>
             
             {isActive && (
                 <>
                    <div className="absolute inset-0 rounded-full border border-blue-400/30 animate-[ping_2s_linear_infinite]" />
                    <div className="absolute inset-0 rounded-full border border-blue-400/20 animate-[ping_2s_linear_infinite_1s]" />
                 </>
             )}
         </div>

         <div className="text-center">
             <h2 className="text-2xl font-bold text-white mb-2">{status}</h2>
             <p className="text-slate-400 max-w-xs mx-auto">
                 {isActive ? t.live.listening : t.live.startPrompt}
             </p>
         </div>

         <button
            onClick={isActive ? cleanup : startSession}
            className={`px-8 py-4 rounded-full font-bold text-lg flex items-center space-x-3 transition-all hover:scale-105 ${
                isActive 
                ? 'bg-red-500/20 text-red-400 border border-red-500 hover:bg-red-500 hover:text-white'
                : 'bg-white text-black hover:bg-blue-50'
            }`}
         >
             {isActive ? <PhoneOff size={24} /> : <Mic size={24} />}
             <span>{isActive ? t.live.endBtn : t.live.startBtn}</span>
         </button>
       </div>
    </div>
  );
};

export default Live;