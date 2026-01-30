import React, { useState } from 'react';
import { Image as ImageIcon, Video, Wand2, RefreshCw, Download, Upload } from 'lucide-react';
import { generateImage, editImage, generateVideo } from '../services/gemini';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { storage, db } from '../services/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc } from 'firebase/firestore';

type StudioMode = 'create-image' | 'edit-image' | 'create-video';

const Studio: React.FC = () => {
  const { t, dir } = useLanguage();
  const { user } = useAuth();
  const [mode, setMode] = useState<StudioMode>('create-image');
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  const [imgSize, setImgSize] = useState<'1K'|'2K'|'4K'>('1K');
  const [videoRatio, setVideoRatio] = useState<'16:9'|'9:16'>('16:9');

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsLoading(true);
    setResultUrl(null);

    try {
        if (mode === 'create-image') {
            const url = await generateImage(prompt, imgSize);
            setResultUrl(url);
        } else if (mode === 'edit-image') {
            if (!uploadedImage) throw new Error("Please upload an image first");
            const url = await editImage(uploadedImage, prompt);
            setResultUrl(url);
        } else if (mode === 'create-video') {
            const url = await generateVideo(prompt, videoRatio);
            setResultUrl(url);
        }
    } catch (e) {
        alert("Generation failed. See console for details.");
        console.error(e);
    } finally {
        setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          // 1. Local Preview
          const reader = new FileReader();
          reader.onload = (ev) => {
              if (ev.target?.result) setUploadedImage(ev.target.result as string);
          };
          reader.readAsDataURL(file);

          // 2. Upload to Firebase (if logged in)
          if (user) {
              try {
                  const storageRef = ref(storage, `uploads/${user.uid}/${Date.now()}_${file.name}`);
                  await uploadBytes(storageRef, file);
                  const downloadURL = await getDownloadURL(storageRef);

                  // 3. Save Metadata
                  await addDoc(collection(db, 'uploads'), {
                      userId: user.uid,
                      fileUrl: downloadURL,
                      fileName: file.name,
                      type: file.type.startsWith('video') ? 'video' : 'image',
                      timestamp: Date.now()
                  });
              } catch (err) {
                  console.error("Upload failed", err);
              }
          }
      }
  };

  return (
    <div className="h-full flex flex-col max-w-6xl mx-auto p-4 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
          <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600 mb-4 md:mb-0">
              {t.studio.title}
          </h2>
          <div className="flex bg-slate-800 p-1 rounded-lg self-start">
             <button onClick={() => {setMode('create-image'); setResultUrl(null);}} className={`px-4 py-2 rounded-md text-sm font-medium ${mode === 'create-image' ? 'bg-purple-600 text-white' : 'text-slate-400'}`}>{t.studio.modes.genImage}</button>
             <button onClick={() => {setMode('edit-image'); setResultUrl(null);}} className={`px-4 py-2 rounded-md text-sm font-medium ${mode === 'edit-image' ? 'bg-purple-600 text-white' : 'text-slate-400'}`}>{t.studio.modes.editImage}</button>
             <button onClick={() => {setMode('create-video'); setResultUrl(null);}} className={`px-4 py-2 rounded-md text-sm font-medium ${mode === 'create-video' ? 'bg-purple-600 text-white' : 'text-slate-400'}`}>{t.studio.modes.genVideo}</button>
          </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Controls */}
          <div className="space-y-6">
              <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
                  <label className="block text-sm font-medium text-slate-300 mb-2">{t.studio.prompt}</label>
                  <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full h-32 bg-slate-900 border border-slate-600 rounded-xl p-4 text-white focus:ring-2 focus:ring-purple-500 outline-none resize-none"
                    placeholder={mode === 'edit-image' ? t.studio.placeholders.edit : t.studio.placeholders.create}
                  />

                  {mode === 'edit-image' && (
                      <div className="mt-4">
                          <label className="block text-sm font-medium text-slate-300 mb-2">{t.studio.sourceImage}</label>
                          <div className="flex items-center space-x-4">
                              <label className="cursor-pointer bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg text-sm flex items-center">
                                  <Upload size={16} className={dir === 'rtl' ? 'ml-2' : 'mr-2'}/> {t.studio.upload}
                                  <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload}/>
                              </label>
                              {uploadedImage && <span className="text-green-400 text-xs">{t.studio.imageLoaded}</span>}
                          </div>
                          {uploadedImage && (
                              <div className="mt-4 w-32 h-32 rounded-lg overflow-hidden border border-slate-600">
                                  <img src={uploadedImage} alt="Source" className="w-full h-full object-cover" />
                              </div>
                          )}
                      </div>
                  )}

                  <div className="mt-6 flex flex-wrap gap-4">
                      {mode === 'create-image' && (
                          <select 
                            value={imgSize} onChange={(e) => setImgSize(e.target.value as any)}
                            className="bg-slate-900 border border-slate-600 text-white text-sm rounded-lg px-3 py-2 outline-none"
                          >
                              <option value="1K">1K Standard</option>
                              <option value="2K">2K High Res</option>
                              <option value="4K">4K Ultra</option>
                          </select>
                      )}
                      {mode === 'create-video' && (
                           <select 
                             value={videoRatio} onChange={(e) => setVideoRatio(e.target.value as any)}
                             className="bg-slate-900 border border-slate-600 text-white text-sm rounded-lg px-3 py-2 outline-none"
                           >
                               <option value="16:9">Landscape (16:9)</option>
                               <option value="9:16">Portrait (9:16)</option>
                           </select>
                      )}
                  </div>

                  <button 
                    onClick={handleGenerate}
                    disabled={isLoading || !prompt || (mode === 'edit-image' && !uploadedImage)}
                    className="mt-6 w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold rounded-xl transition-colors flex items-center justify-center"
                  >
                      {isLoading ? <RefreshCw className={`animate-spin ${dir === 'rtl' ? 'ml-2' : 'mr-2'}`} /> : <Wand2 className={dir === 'rtl' ? 'ml-2' : 'mr-2'} />}
                      {t.studio.genBtn} {mode === 'create-video' ? 'Video' : 'Image'}
                  </button>
              </div>
          </div>

          {/* Preview */}
          <div className="bg-slate-900 rounded-2xl border-2 border-dashed border-slate-700 flex items-center justify-center relative overflow-hidden min-h-[400px]">
              {isLoading ? (
                  <div className="text-center">
                      <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                      <p className="text-purple-400 font-medium">{t.studio.creating}</p>
                      {mode === 'create-video' && <p className="text-xs text-slate-500 mt-2">{t.studio.videoWait}</p>}
                  </div>
              ) : resultUrl ? (
                  mode === 'create-video' ? (
                      <video src={resultUrl} controls autoPlay loop className="max-w-full max-h-full rounded-lg shadow-2xl" />
                  ) : (
                      <img src={resultUrl} alt="Result" className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
                  )
              ) : (
                  <div className="text-slate-500 flex flex-col items-center">
                      {mode === 'create-video' ? <Video size={48} className="mb-2 opacity-50"/> : <ImageIcon size={48} className="mb-2 opacity-50"/>}
                      <p>{t.studio.result}</p>
                  </div>
              )}
              
              {resultUrl && (
                  <a 
                    href={resultUrl} 
                    download={`gemini-generated.${mode === 'create-video' ? 'mp4' : 'png'}`}
                    className={`absolute bottom-4 p-3 bg-slate-900/80 text-white rounded-full hover:bg-black backdrop-blur-md ${dir === 'rtl' ? 'left-4' : 'right-4'}`}
                  >
                      <Download size={20} />
                  </a>
              )}
          </div>
      </div>
    </div>
  );
};

export default Studio;