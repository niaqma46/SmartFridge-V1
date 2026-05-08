import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Camera, Upload, RefreshCw, Check, AlertCircle, Scan, Sparkles } from 'lucide-react';
import { aiService } from '../services/aiService';
import { fridgeItemService } from '../services/fridgeItemService';
import { auth } from '../lib/firebase';
import { cn } from '../lib/utils';

interface Props {
  onClose: () => void;
}

type Mode = 'select' | 'webcam' | 'preview';

interface DetectedItem {
  name: string;
  category: string;
  selected: boolean;
}

export default function ScannerModal({ onClose }: Props) {
  const [mode, setMode] = useState<Mode>('select');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [detectedItems, setDetectedItems] = useState<DetectedItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stop camera when component unmounts or mode changes
  useEffect(() => {
    return () => stopCamera();
  }, [mode]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' },
        audio: false 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setMode('webcam');
      setError(null);
    } catch (err) {
      console.error("Camera error:", err);
      setError("Unable to access camera. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setImage(dataUrl);
      stopCamera();
      analyzePhoto(dataUrl);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImage(base64);
        analyzePhoto(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzePhoto = async (base64: string) => {
    setLoading(true);
    setMode('preview');
    setError(null);
    try {
      const results = await aiService.analyzeFridgeImage(base64);
      setDetectedItems(results.map(item => ({ ...item, selected: true })));
    } catch (err) {
      console.error("Analysis error:", err);
      setError("Failed to analyze image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveItems = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const selectedItems = detectedItems.filter(i => i.selected);
      for (const item of selectedItems) {
        // Set default expiry to 7 days from now for detected items
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 7);
        
        // Sanitize category to match rules enum
        const validCategories = ['Vegetables', 'Fruits', 'Meat', 'Seafood', 'Dairy', 'Others'];
        const sanitizedCategory = validCategories.includes(item.category) ? item.category : 'Others';
        
        await fridgeItemService.addItem({
          name: item.name,
          category: sanitizedCategory,
          expiryDate,
          addedDate: new Date(),
          isOpened: false,
          storageType: 'Fridge',
        });
      }
      onClose();
    } catch (err) {
      console.error("Save error:", err);
      setError("Failed to save items to inventory.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 overflow-hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="p-8 pb-4 flex items-center justify-between border-b border-slate-800 shadow-sm z-10 bg-slate-900">
           <div className="flex items-center gap-3">
              <div className="bg-blue-600/20 p-3 rounded-2xl">
                 <Scan className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h2 className="text-xl font-black uppercase tracking-tight text-white italic">Neural <span className="text-blue-500 font-normal">Scanner</span></h2>
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.3em]">AI Resource Detection</p>
              </div>
           </div>
           <button onClick={onClose} className="p-3 hover:bg-slate-800 rounded-2xl transition-colors text-slate-500 hover:text-white">
             <X className="w-6 h-6" />
           </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {mode === 'select' && (
              <motion.div
                key="select"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full min-h-[300px]"
              >
                <button
                  onClick={startCamera}
                  className="flex flex-col items-center justify-center gap-4 bg-slate-800/40 border-2 border-slate-800 border-dashed hover:border-blue-500/50 hover:bg-blue-600/5 transition-all rounded-[32px] group"
                >
                  <div className="w-16 h-16 bg-blue-600/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Camera className="w-8 h-8 text-blue-400" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-white font-black uppercase tracking-widest text-sm">Webcam Scan</h3>
                    <p className="text-slate-500 text-[10px] font-bold uppercase mt-1">Live Capture</p>
                  </div>
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-4 bg-slate-800/40 border-2 border-slate-800 border-dashed hover:border-blue-500/50 hover:bg-blue-600/5 transition-all rounded-[32px] group"
                >
                  <div className="w-16 h-16 bg-blue-600/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8 text-blue-400" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-white font-black uppercase tracking-widest text-sm">Upload Image</h3>
                    <p className="text-slate-500 text-[10px] font-bold uppercase mt-1">From Local Storage</p>
                  </div>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileUpload}
                  />
                </button>
              </motion.div>
            )}

            {mode === 'webcam' && (
              <motion.div
                key="webcam"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="relative aspect-video bg-black rounded-[32px] overflow-hidden border border-slate-800">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 pointer-events-none border-[40px] border-black/20">
                     <div className="w-full h-full border-2 border-blue-500/30 rounded-xl relative">
                        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-blue-400"></div>
                        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-blue-400"></div>
                        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-blue-400"></div>
                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-blue-400"></div>
                     </div>
                  </div>
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={() => setMode('select')}
                    className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={capturePhoto}
                    className="flex-[2] py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all shadow-lg shadow-blue-900/40 flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Capture & Analyze
                  </button>
                </div>
              </motion.div>
            )}

            {mode === 'preview' && (
              <motion.div
                key="preview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-8"
              >
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-20 gap-6 text-center">
                    <div className="relative">
                      <div className="w-20 h-20 border-4 border-blue-500/10 border-t-blue-500 rounded-full animate-spin" />
                      <Sparkles className="w-6 h-6 text-blue-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold mb-2 text-white">Analyzing Spectrum...</h3>
                      <p className="text-slate-500 max-w-xs text-xs font-bold uppercase tracking-widest leading-loose">Gemini Vision is identifying inventory objects.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-6 items-start">
                       <div className="w-32 aspect-square rounded-2xl overflow-hidden border border-slate-800 shrink-0">
                          <img src={image!} alt="Capture" className="w-full h-full object-cover" />
                       </div>
                       <div className="flex-grow pt-2">
                          <h3 className="text-lg font-black text-white uppercase tracking-tight mb-1">Analysis Complete</h3>
                          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Detected {detectedItems.length} potential resources</p>
                       </div>
                    </div>

                    <div className="space-y-2">
                      {detectedItems.map((item, idx) => (
                        <div 
                          key={idx}
                          onClick={() => {
                            const newItems = [...detectedItems];
                            newItems[idx].selected = !newItems[idx].selected;
                            setDetectedItems(newItems);
                          }}
                          className={cn(
                            "flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all",
                            item.selected 
                              ? "bg-blue-600/10 border-blue-500" 
                              : "bg-slate-800/40 border-slate-800 opacity-60"
                          )}
                        >
                          <div className="flex items-center gap-3">
                             <div className={cn(
                               "w-8 h-8 rounded-lg flex items-center justify-center",
                               item.selected ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-500"
                             )}>
                                {item.selected ? <Check className="w-4 h-4" /> : idx + 1}
                             </div>
                             <div>
                               <h4 className="text-sm font-black text-white uppercase tracking-tight">{item.name}</h4>
                               <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{item.category}</p>
                             </div>
                          </div>
                          {item.selected && (
                            <span className="text-[8px] font-black uppercase text-blue-400 tracking-widest px-2 py-1 bg-blue-400/10 rounded-md">Verified</span>
                          )}
                        </div>
                      ))}
                    </div>

                    {error && (
                      <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <p className="text-xs font-medium">{error}</p>
                      </div>
                    )}

                    <div className="flex gap-4">
                      <button
                        onClick={() => setMode('select')}
                        className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all"
                      >
                        Retake Scan
                      </button>
                      <button
                        onClick={handleSaveItems}
                        disabled={!detectedItems.some(i => i.selected)}
                        className="flex-[2] py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-30 disabled:hover:bg-blue-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all shadow-lg shadow-blue-900/40 flex items-center justify-center gap-2"
                      >
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                        Integrate Resources
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        {/* Hidden Canvas for Capture */}
        <canvas ref={canvasRef} className="hidden" />
      </motion.div>
    </div>
  );
}
