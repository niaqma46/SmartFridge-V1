import React, { useState, useRef, useEffect } from 'react';
import { FridgeItem, StorageType } from '../lib/types';
import { fridgeItemService } from '../services/fridgeItemService';
import { aiService } from '../services/aiService';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Camera, 
  Archive, 
  Thermometer, 
  Clock, 
  Info, 
  Trash2, 
  Sparkles,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';

interface Props {
  item?: FridgeItem;
  onClose: () => void;
}

export default function ItemFormModal({ item, onClose }: Props) {
  const [name, setName] = useState(item?.name || '');
  const [category, setCategory] = useState(item?.category || 'Vegetables');
  const [storageType, setStorageType] = useState<StorageType>(item?.storageType || 'Fridge');
  const [expiryDate, setExpiryDate] = useState(item?.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : '');
  const [isOpened, setIsOpened] = useState(item?.isOpened || false);
  const [imageUrl, setImageUrl] = useState(item?.imageUrl || '');
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'success' | 'fail'>('idle');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (item) {
        await fridgeItemService.updateItem(item.id, {
          name,
          category,
          storageType,
          expiryDate: new Date(expiryDate),
          isOpened,
          imageUrl
        });
      } else {
        await fridgeItemService.addItem({
          name,
          category,
          storageType,
          addedDate: new Date(),
          expiryDate: new Date(expiryDate),
          isOpened,
          imageUrl
        });
      }
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDelete = async () => {
    if (!item) return;
    
    // Use state-based confirmation instead of window.confirm for iframe compatibility
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      // Auto-reset confirmation state after 3 seconds
      setTimeout(() => setConfirmingDelete(false), 3000);
      return;
    }

    setLoading(true);
    try {
      await fridgeItemService.deleteItem(item.id);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanStatus('scanning');
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result as string;
        const date = await aiService.scanExpiryDate(base64);
        if (date) {
          setExpiryDate(date.toISOString().split('T')[0]);
          setScanStatus('success');
        } else {
          setScanStatus('fail');
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setScanStatus('fail');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-[40px] shadow-2xl overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-blue-600/30" />
        
        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tight text-white">
                {item ? 'Resource Manager' : 'New Resource'}
              </h2>
              <p className="text-slate-500 text-[9px] font-black uppercase tracking-[0.3em] mt-1">Smart Engine Monitoring</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-xl transition-colors">
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-6">
                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-slate-600 mb-2 ml-1">Asset Name</label>
                  <input
                    autoFocus
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Filet Mignon"
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors font-bold uppercase placeholder:normal-case placeholder:font-medium text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-slate-600 mb-2 ml-1">Classification</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors font-bold appearance-none text-sm"
                  >
                    {['Vegetables', 'Fruits', 'Meat', 'Seafood', 'Dairy', 'Others'].map(c => (
                      <option key={c} value={c} className="bg-slate-950">{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                   <label className="block text-[9px] font-black uppercase tracking-widest text-slate-600 mb-2 ml-1 flex items-center justify-between">
                    Life Cycle Span
                    <button 
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "flex items-center gap-1.5 px-2 py-0.5 rounded-lg border transition-all text-[8px] font-black uppercase tracking-tighter",
                        scanStatus === 'scanning' ? "bg-blue-500/20 text-blue-400 border-blue-400/20" :
                        scanStatus === 'success' ? "bg-emerald-500/20 text-emerald-400 border-emerald-400/20" :
                        "bg-slate-950 text-blue-400 border-slate-800 hover:bg-slate-800"
                      )}
                    >
                      <Camera className="w-3 h-3" />
                      {scanStatus === 'scanning' ? 'Scanning...' : 'Vision Scan'}
                    </button>
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors font-mono uppercase text-sm"
                    required
                  />
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleScan}
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-slate-600 mb-2 ml-1">Containment</label>
                  <div className="flex gap-2">
                    {(['Fridge', 'Freezer', 'Pantry'] as const).map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStorageType(s)}
                        className={cn(
                          "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-tighter border transition-all",
                          storageType === s 
                            ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-900/20" 
                            : "bg-slate-950 border-slate-800 text-slate-600 hover:text-slate-400"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 py-2 border-y border-slate-800/50">
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className={cn(
                  "w-5 h-5 rounded-lg border flex items-center justify-center transition-all",
                  isOpened ? "bg-blue-600 border-blue-600 text-white shadow-lg" : "border-slate-800 bg-slate-950"
                )}>
                  <input 
                    type="checkbox" 
                    className="hidden" 
                    checked={isOpened}
                    onChange={(e) => setIsOpened(e.target.checked)}
                  />
                  {isOpened && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}><AlertCircle className="w-3.5 h-3.5" /></motion.div>}
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 group-hover:text-slate-300 transition-colors">Seal Compromised (Opened)</span>
              </label>
            </div>

            {/* AI Insight Section (only if editing) */}
            {item?.prediction && (
               <div className="bg-blue-600/5 border border-blue-600/10 rounded-3xl p-5 mb-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-blue-400">Neural Freshness Result</span>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-black mb-1 text-slate-200 uppercase tracking-tight">{item.prediction.status}</h4>
                      <p className="text-xs text-slate-500 leading-relaxed font-medium capitalize">{item.prediction.recommendation}</p>
                    </div>
                    <div className="flex items-center gap-4 pt-4 border-t border-slate-800/50">
                      <div className="flex-1">
                        <p className="text-[8px] uppercase font-black text-slate-600 tracking-[0.2em] mb-1.5">Degradation Risk</p>
                        <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: item.prediction.risk === 'high' ? '100%' : item.prediction.risk === 'medium' ? '50%' : '15%' }}
                            className={cn("h-full", 
                              item.prediction.risk === 'high' ? 'bg-red-500' : 
                              item.prediction.risk === 'medium' ? 'bg-yellow-500' : 'bg-blue-400'
                            )}
                          />
                        </div>
                      </div>
                      <div className="text-right">
                         <p className="text-[8px] uppercase font-black text-slate-600 tracking-[0.2em] mb-1">Index Updated</p>
                         <p className="text-[10px] font-mono font-bold text-slate-500">{item.prediction.updatedAt.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                      </div>
                    </div>
                  </div>
               </div>
            )}

            <div className="flex gap-4 pt-6">
              {item && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className={cn(
                    "flex items-center justify-center gap-2 p-4 rounded-2xl transition-all border",
                    confirmingDelete 
                      ? "bg-red-500 text-white border-red-400 font-black uppercase text-[10px] px-6 shadow-lg shadow-red-900/40" 
                      : "bg-red-500/10 hover:bg-red-500/20 border-red-500/20 text-red-500"
                  )}
                >
                  {confirmingDelete ? (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Confirm Removal
                    </>
                  ) : (
                    <Trash2 className="w-5 h-5" />
                  )}
                </button>
              )}
              <button
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-xs tracking-[0.2em] py-4 rounded-2xl transition-all shadow-xl shadow-blue-900/20 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    {item ? 'Update Analysis' : 'Register Resource'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
