import { useState, useEffect } from 'react';
import { auth } from '../lib/firebase';
import { fridgeItemService } from '../services/fridgeItemService';
import { FridgeItem } from '../lib/types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ChevronRight, 
  ChefHat,
  LogOut,
  Camera,
  Filter,
  Sparkles,
  UtensilsCrossed
} from 'lucide-react';
import { cn, formatDate, getDaysRemaining } from '../lib/utils';
import ItemFormModal from './ItemFormModal';
import RecipeModal from './RecipeModal';
import ScannerModal from './ScannerModal';

export default function Dashboard() {
  const [items, setItems] = useState<FridgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<FridgeItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'All' | 'Expiring' | 'Expired'>('All');

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    
    setLoading(true);
    const unsubscribe = fridgeItemService.subscribeToItems(user.uid, (data) => {
      setItems(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const days = getDaysRemaining(item.expiryDate);
    
    if (activeFilter === 'Expired') return matchesSearch && days <= 0;
    if (activeFilter === 'Expiring') return matchesSearch && days > 0 && days <= 3;
    return matchesSearch;
  });

  const expiringSoonCount = items.filter(i => {
    const days = getDaysRemaining(i.expiryDate);
    return days > 0 && days <= 3;
  }).length;

  const expiredCount = items.filter(i => getDaysRemaining(i.expiryDate) <= 0).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-6 overflow-x-hidden flex flex-col gap-6">
      {/* Header Navigation */}
      <nav className="flex justify-between items-center bg-slate-900/40 border border-slate-800 rounded-2xl px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20">
            <UtensilsCrossed className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white italic">SmartFridge <span className="text-blue-500 font-normal">AI</span></span>
        </div>
        
        <div className="flex gap-4 items-center">
          <div className="hidden md:flex flex-col text-right">
            <span className="text-sm font-medium">{auth.currentUser?.displayName || 'Chef'}</span>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Kitchen Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowRecipeModal(true)}
              className="bg-slate-800 hover:bg-slate-700 text-blue-400 p-2 rounded-xl border border-slate-700 transition-all"
              title="AI Recipes"
            >
              <ChefHat className="w-5 h-5" />
            </button>
            <button 
              onClick={() => auth.signOut()}
              className="bg-slate-800 hover:bg-red-500/20 p-2 rounded-xl border border-slate-700 transition-all text-slate-400 hover:text-red-400"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-3 gap-6 flex-grow">
        {/* Summary Box */}
        <div className="col-span-1 row-span-1 bg-slate-900/50 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-slate-400 text-[10px] uppercase tracking-widest font-bold mb-4">Status Overview</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <span className="text-4xl font-black text-white">{items.length}</span>
                <span className="text-slate-500 text-[10px] font-bold uppercase tracking-widest pb-1">Total Items</span>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (items.length / 50) * 100)}%` }}
                  className="h-full bg-blue-500" 
                />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            <div className="text-center">
              <div className="text-emerald-400 font-black text-lg">{items.length - expiringSoonCount - expiredCount}</div>
              <div className="text-[8px] uppercase font-bold text-slate-500 tracking-tighter">Fresh</div>
            </div>
            <div className="text-center">
              <div className="text-yellow-400 font-black text-lg">{expiringSoonCount}</div>
              <div className="text-[8px] uppercase font-bold text-slate-500 tracking-tighter">Soon</div>
            </div>
            <div className="text-center">
              <div className="text-red-400 font-black text-lg">{expiredCount}</div>
              <div className="text-[8px] uppercase font-bold text-slate-500 tracking-tighter">Late</div>
            </div>
          </div>
        </div>

        {/* Main Inventory List */}
        <div className="col-span-1 md:col-span-2 row-span-3 bg-slate-900/40 border border-slate-800 rounded-[32px] p-6 flex flex-col overflow-hidden shadow-2xl">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h2 className="text-xl font-bold text-white tracking-tight">Inventory Engine</h2>
            <div className="flex gap-2 w-full sm:w-auto">
              {(['All', 'Expiring', 'Expired'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveFilter(tab)}
                  className={cn(
                    "flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border",
                    activeFilter === tab 
                      ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-900/20" 
                      : "bg-slate-800/50 border-slate-700 text-slate-500 hover:text-slate-300"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mb-4 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
            <input 
              type="text" 
              placeholder="Filter inventory..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-800/30 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 outline-none focus:border-blue-500/30 text-sm font-medium transition-all"
            />
          </div>

          <div className="flex-grow space-y-3 overflow-y-auto pr-1">
            {loading ? (
              [1, 2, 3].map(i => <div key={i} className="h-16 bg-slate-800/20 rounded-2xl animate-pulse" />)
            ) : filteredItems.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-full text-slate-500 opacity-50 space-y-2">
                 <Search className="w-8 h-8" />
                 <p className="text-xs font-bold uppercase tracking-widest">No matching items</p>
               </div>
            ) : (
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item) => (
                  <ItemRow 
                    key={item.id} 
                    item={item} 
                    onClick={() => setSelectedItem(item)}
                  />
                ))}
              </AnimatePresence>
            )}
          </div>
          
          <button 
            onClick={() => setShowAddModal(true)}
            className="mt-4 w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-2xl font-black uppercase text-xs tracking-[0.2em] transition-all shadow-xl shadow-blue-900/20 active:scale-[0.98]"
          >
            + New Resource
          </button>
        </div>

        {/* AI Intelligence Panel */}
        <div className="col-span-1 row-span-2 bg-gradient-to-br from-indigo-900/40 to-blue-900/40 border border-blue-500/20 rounded-3xl p-6 flex flex-col justify-between overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
             <Sparkles className="w-20 h-20 text-blue-400" />
          </div>
          
          <div className="flex items-center gap-2 mb-4 relative z-10">
            <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></div>
            <h3 className="text-blue-200 text-[10px] uppercase tracking-[0.2em] font-black">AI Analysis Engine</h3>
          </div>
          
          <div className="flex-grow flex flex-col justify-center items-center text-center space-y-6 relative z-10">
            <div className="relative">
              <svg className="w-28 h-28 transform -rotate-90">
                <circle cx="56" cy="56" r="50" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-800/50" />
                <motion.circle 
                  cx="56" cy="56" r="50" stroke="currentColor" strokeWidth="8" fill="transparent" 
                  strokeDasharray="314" 
                  strokeDashoffset={314 - (314 * (items.length > 0 ? (items.filter(i => getDaysRemaining(i.expiryDate) > 3).length / items.length) : 1))}
                  className="text-blue-400 shadow-[0_0_15px_rgba(96,165,250,0.5)]" 
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black text-white">
                  {items.length > 0 ? Math.round((items.filter(i => getDaysRemaining(i.expiryDate) > 3).length / items.length) * 100) : 100}%
                </span>
                <span className="text-[8px] text-blue-200 uppercase font-black tracking-tighter">Optimal</span>
              </div>
            </div>
            
            <div className="min-h-[60px] flex items-center justify-center">
              <p className="text-sm text-blue-100 italic font-medium leading-relaxed px-2">
                {items.length > 0 
                  ? items.find(i => getDaysRemaining(i.expiryDate) <= 1)?.prediction?.status 
                    ? `"${items.find(i => getDaysRemaining(i.expiryDate) <= 1)?.prediction?.status}"`
                    : "Inventory scanning complete. Efficiency levels are stable."
                  : "Fridge empty. Efficiency at 100%. Waiting for input."
                }
              </p>
            </div>
            
            <div className="w-full space-y-2">
              <div className="flex justify-between text-[8px] text-blue-300 font-black uppercase tracking-widest">
                <span>Spoilage Risk</span>
                <span>{expiredCount > 0 ? 'High' : expiringSoonCount > 0 ? 'Medium' : 'Low'}</span>
              </div>
              <div className="h-1 bg-blue-950 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: items.length > 0 ? `${(expiredCount / items.length) * 100 || (expiringSoonCount / items.length) * 50 || 10}%` : '0%' }}
                  className={cn("h-full transition-all", 
                    expiredCount > 0 ? 'bg-red-500' : expiringSoonCount > 0 ? 'bg-yellow-500' : 'bg-blue-400'
                  )} 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Action: Scan (Mobile friendly version of Bento Scan) */}
        <button 
          onClick={() => setShowScannerModal(true)}
          className="col-span-1 row-span-1 bg-blue-600 rounded-3xl p-6 flex flex-col justify-between items-center text-center shadow-xl shadow-blue-900/40 border border-blue-400/30 group hover:bg-blue-500 transition-all active:scale-[0.98]"
        >
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
            <Camera className="w-6 h-6 text-white" />
          </div>
          <div>
            <h4 className="text-white font-black uppercase tracking-tight text-sm">AI Vision Scanner</h4>
            <p className="text-blue-100 text-[9px] font-bold uppercase tracking-widest opacity-60">Neural Resource Detection</p>
          </div>
          <span className="w-full py-2 bg-white text-blue-600 rounded-xl font-black text-[10px] uppercase tracking-tighter">Launch Scanner</span>
        </button>

        {/* Smart Recipes Card */}
        <div className="col-span-1 row-span-1 bg-slate-900/50 border border-slate-800 rounded-3xl p-6 flex flex-col relative overflow-hidden group">
          <h3 className="text-slate-500 text-[10px] uppercase tracking-[0.2em] font-black mb-4">Waste-Free Lab</h3>
          <div className="flex gap-3">
            <div className="w-12 h-12 bg-slate-800 rounded-xl shrink-0 overflow-hidden border border-slate-700 flex items-center justify-center">
              <div className="w-full h-full bg-gradient-to-br from-orange-400 to-red-600 opacity-60 animate-pulse"></div>
              <ChefHat className="w-5 h-5 text-white absolute" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-white font-black text-xs uppercase tracking-tight truncate leading-tight">Zero-Waste Protocol</span>
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-tighter mt-1">{items.length} ingredients analyzed</span>
            </div>
          </div>
          <button 
            onClick={() => setShowRecipeModal(true)}
            className="mt-auto text-blue-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-1 hover:text-blue-300 transition-colors"
          >
            Access Steps 
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </main>

      {/* Footer Bar */}
      <footer className="flex justify-between items-center text-[9px] text-slate-600 px-2 font-black uppercase tracking-[0.2em] mt-4">
        <div className="flex gap-6">
          <span>Storage: {items.length} / 100 Units</span>
          <span className="hidden sm:inline">Neural Link: Active</span>
        </div>
        <div className="flex gap-4 items-center">
          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span> IoT Online</span>
          <span className="opacity-40">v1.0.4-LOCKED</span>
        </div>
      </footer>

      {showAddModal && (
        <ItemFormModal 
          onClose={() => setShowAddModal(false)} 
        />
      )}

      {selectedItem && (
        <ItemFormModal 
          item={selectedItem} 
          onClose={() => setSelectedItem(null)} 
        />
      )}

      {showRecipeModal && (
        <RecipeModal 
          items={items}
          onClose={() => setShowRecipeModal(false)}
        />
      )}

      {showScannerModal && (
        <ScannerModal 
          onClose={() => setShowScannerModal(false)}
        />
      )}
    </div>
  );
}

function ItemRow({ item, onClick }: { item: FridgeItem; onClick: () => void; key?: string | number }) {
  const days = getDaysRemaining(item.expiryDate);
  const isExpired = days <= 0;
  const isExpiringSoon = days > 0 && days <= 3;

  const getStatusIcon = () => {
    const iconClass = "w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-lg";
    if (isExpired) return <div className={cn(iconClass, "bg-red-500/20 text-red-400 border border-red-500/20 shadow-red-900/10")}>⚠️</div>;
    if (isExpiringSoon) return <div className={cn(iconClass, "bg-yellow-500/20 text-yellow-400 border border-yellow-500/20 shadow-yellow-900/10")}>⏳</div>;
    return <div className={cn(iconClass, "bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 shadow-emerald-900/10")}>🥬</div>;
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      onClick={onClick}
      className="group cursor-pointer flex items-center gap-4 bg-slate-800/20 p-4 rounded-2xl border border-slate-700/50 hover:bg-slate-800/40 hover:border-blue-500/30 transition-all"
    >
      {getStatusIcon()}
      <div className="flex-grow min-w-0">
        <div className="flex justify-between items-center mb-0.5">
          <h4 className="font-black text-white uppercase tracking-tight truncate mr-2">{item.name}</h4>
          <span className={cn(
            "flex-shrink-0 px-2 py-0.5 text-[9px] font-black rounded uppercase tracking-widest border",
            isExpired ? 'bg-red-500/10 text-red-500 border-red-500/20' : 
            isExpiringSoon ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 
            'bg-blue-500/10 text-blue-400 border-blue-500/20'
          )}>
            {isExpired ? 'Expired' : `${days} Days`}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
            {item.category} • {item.storageType}
          </p>
          {item.prediction && (
            <p className="text-[9px] font-black text-blue-400 uppercase tracking-tighter opacity-60 group-hover:opacity-100 transition-opacity">
              Health: {item.prediction.risk === 'high' ? 'CRITICAL' : item.prediction.risk === 'medium' ? 'WATCH' : 'NOMINAL'}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
