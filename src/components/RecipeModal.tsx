import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChefHat, Sparkles, UtensilsCrossed, Clock, ChevronRight, Check } from 'lucide-react';
import { aiService, Recipe } from '../services/aiService';
import { cn, getDaysRemaining } from '../lib/utils';
import { FridgeItem } from '../lib/types';

interface Props {
  items: FridgeItem[];
  onClose: () => void;
}

type Step = 'selecting' | 'loading' | 'recipes';

export default function RecipeModal({ items, onClose }: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [step, setStep] = useState<Step>('selecting');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  const toggleIngredient = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectedItemNames = items
    .filter(item => selectedIds.includes(item.id))
    .map(item => item.name);

  const handleGenerate = async () => {
    if (selectedItemNames.length === 0) return;
    
    setStep('loading');
    try {
      const data = await aiService.suggestRecipes(selectedItemNames);
      setRecipes(data);
      setStep('recipes');
    } catch (err) {
      console.error(err);
      setStep('selecting');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden text-slate-200">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/90 backdrop-blur-md"
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-4xl max-h-[90vh] bg-slate-950 border border-slate-800 rounded-[48px] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-10 pb-0 flex items-center justify-between z-10 bg-gradient-to-b from-slate-950 via-slate-950 to-transparent">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600/20 p-4 rounded-3xl border border-blue-500/10">
              <ChefHat className="w-8 h-8 text-blue-400" />
            </div>
            <div>
              <h2 className="text-3xl font-black uppercase tracking-tight text-white italic">
                AI Synthesis <span className="text-blue-500 font-normal">Lab</span>
              </h2>
              <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mt-1">
                {step === 'selecting' 
                  ? `Assemble Ingredients (${selectedIds.length} selected)` 
                  : `Analyzing ${selectedIds.length} resources`
                }
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-900 rounded-2xl transition-colors text-slate-500 hover:text-white">
            <X className="w-8 h-8" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-10 pt-6">
          <AnimatePresence mode="wait">
            {step === 'selecting' && (
              <motion.div 
                key="selecting"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col h-full"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {items.length === 0 ? (
                    <div className="col-span-full py-20 text-center bg-slate-900/40 rounded-[32px] border border-dashed border-slate-800">
                      <UtensilsCrossed className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                      <p className="text-slate-500 font-black uppercase tracking-widest text-xs">Inventory Empty</p>
                    </div>
                  ) : (
                    items.map(item => {
                      const days = getDaysRemaining(item.expiryDate);
                      const isSelected = selectedIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          onClick={() => toggleIngredient(item.id)}
                          className={cn(
                            "flex items-center gap-4 p-4 rounded-2xl border transition-all text-left group",
                            isSelected 
                              ? "bg-blue-600/10 border-blue-500 shadow-lg shadow-blue-900/10" 
                              : "bg-slate-900/40 border-slate-800 hover:border-slate-700"
                          )}
                        >
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all",
                            isSelected ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-500"
                          )}>
                            {isSelected ? <Check className="w-5 h-5" /> : '🥬'}
                          </div>
                          <div className="flex-grow min-w-0">
                            <h4 className="font-black text-xs uppercase tracking-tight text-white truncate">{item.name}</h4>
                            <p className={cn(
                              "text-[8px] font-black uppercase tracking-tighter",
                              days <= 3 ? "text-yellow-400" : "text-slate-500"
                            )}>
                              {days <= 0 ? 'Expired' : `${days} Days Remaining`}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
                
                <button
                  disabled={selectedIds.length === 0}
                  onClick={handleGenerate}
                  className="mt-auto w-full py-5 bg-blue-600 hover:bg-blue-500 disabled:opacity-30 disabled:hover:bg-blue-600 text-white rounded-[24px] font-black uppercase text-xs tracking-[0.4em] transition-all shadow-2xl shadow-blue-900/40 flex items-center justify-center gap-3 active:scale-[0.98]"
                >
                  <Sparkles className="w-5 h-5" />
                  Synthesize Protocols
                </button>
              </motion.div>
            )}

            {step === 'loading' && (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center min-h-[400px] gap-6 text-center"
              >
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-blue-500/10 border-t-blue-500 rounded-full animate-spin" />
                  <Sparkles className="w-6 h-6 text-blue-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">Processing Culinary Logic...</h3>
                  <p className="text-slate-500 max-w-xs text-xs font-bold uppercase tracking-widest leading-loose">
                    Gemini Bridge is generating optimized meal protocols from {selectedIds.length} ingredients.
                  </p>
                </div>
              </motion.div>
            )}

            {step === 'recipes' && (
              <motion.div 
                key="recipes"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col h-full"
              >
                {recipes.length === 0 ? (
                  <div className="text-center py-20 bg-slate-900/40 rounded-[40px] border border-dashed border-slate-800">
                    <UtensilsCrossed className="w-16 h-16 text-slate-800 mx-auto mb-6" />
                    <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-3">Protocol Error</h3>
                    <p className="text-slate-500 max-w-sm mx-auto text-sm font-medium">Insufficient resource diversity to generate valid recipes. Try different ingredients.</p>
                    <button 
                      onClick={() => setStep('selecting')}
                      className="mt-6 text-blue-400 font-black uppercase text-[10px] tracking-widest hover:text-blue-300"
                    >
                      ← Reconfigure Selection
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-center mb-6">
                       <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Suggested Executions</p>
                       <button 
                        onClick={() => setStep('selecting')}
                        className="text-blue-400 font-black uppercase text-[10px] tracking-widest hover:text-blue-300 transition-colors"
                      >
                        Change Ingredients
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {recipes.map((recipe, idx) => (
                        <RecipeCard 
                          key={idx} 
                          recipe={recipe} 
                          isSelected={selectedRecipe?.name === recipe.name}
                          onClick={() => setSelectedRecipe(recipe)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Selected Recipe Detail Layer */}
        <AnimatePresence>
          {selectedRecipe && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 z-20 bg-slate-950 flex flex-col"
            >
              <div className="p-10 pb-6 flex items-center justify-between border-b border-slate-900">
                <button 
                  onClick={() => setSelectedRecipe(null)}
                  className="flex items-center gap-2 text-slate-500 hover:text-blue-400 font-black uppercase text-[10px] tracking-widest transition-colors"
                >
                  <ChevronRight className="w-4 h-4 rotate-180" />
                  Return to Index
                </button>
                <div className="flex items-center gap-2 px-4 py-1 rounded-full bg-blue-600/10 border border-blue-500/20">
                   <Sparkles className="w-3 h-3 text-blue-400" />
                   <span className="text-[9px] font-black uppercase text-blue-400 tracking-widest">Neural Generated</span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-10 grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-10">
                   <div>
                      <h2 className="text-4xl font-black uppercase tracking-tighter mb-4 leading-none text-white">{selectedRecipe.name}</h2>
                      <p className="text-slate-500 font-medium italic text-lg leading-relaxed">"{selectedRecipe.imageDescription}"</p>
                   </div>

                   <div className="space-y-4">
                      <h3 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-blue-400">
                        <UtensilsCrossed className="w-4 h-4" />
                        Resource List
                      </h3>
                      <div className="grid grid-cols-1 gap-2">
                         {selectedRecipe.ingredients.map((ing, i) => (
                           <div key={i} className="flex items-center gap-3 p-4 bg-slate-900/40 border border-slate-900 rounded-2xl">
                              <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                              <span className="text-sm font-medium text-slate-300">{ing}</span>
                           </div>
                         ))}
                      </div>
                   </div>
                </div>

                <div className="space-y-4">
                  <h3 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400">
                    <Clock className="w-4 h-4" />
                    Protocol Sequence
                  </h3>
                  <div className="space-y-4">
                    {selectedRecipe.steps.map((step, i) => (
                      <div key={i} className="flex gap-4 group">
                        <span className="flex-shrink-0 w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center font-mono text-[10px] font-black text-slate-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                          {i + 1}
                        </span>
                        <p className="text-sm leading-relaxed text-slate-400 pt-1 group-hover:text-slate-200 transition-colors">{step}</p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-12 bg-blue-600/5 border border-blue-600/10 rounded-[32px] p-8 text-center relative overflow-hidden">
                    <ChefHat className="w-10 h-10 text-blue-600/20 absolute -bottom-2 -right-2 rotate-12" />
                    <p className="text-xs font-bold text-slate-400 leading-relaxed italic relative z-10">"Cooking is the intersection of logic and creativity. Execute with precision."</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function RecipeCard({ recipe, isSelected, onClick }: { recipe: Recipe; isSelected: boolean; onClick: () => void; key?: string | number }) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "cursor-pointer group p-8 rounded-[40px] border transition-all",
        isSelected 
          ? "bg-blue-600/10 border-blue-500 shadow-[0_0_40px_rgba(59,130,246,0.1)]" 
          : "bg-slate-900 border-slate-800 hover:border-blue-500/30 hover:bg-slate-900/60 shadow-2xl"
      )}
    >
      <div className="flex items-start justify-between mb-6">
        <h3 className="text-2xl font-black uppercase tracking-tight flex-1 mr-4 italic text-white">{recipe.name}</h3>
        <div className="bg-slate-800 p-3 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-all shadow-lg border border-slate-700">
          <ChevronRight className="w-5 h-5" />
        </div>
      </div>
      
      <p className="text-sm text-slate-500 font-medium mb-8 leading-relaxed italic">{recipe.imageDescription}</p>
      
      <div className="flex gap-2 flex-wrap">
        {recipe.ingredients.slice(0, 3).map((ing, i) => (
          <span key={i} className="px-3 py-1 rounded-full bg-slate-950 border border-slate-900 text-[8px] font-black uppercase tracking-widest text-slate-600">
            {ing.split(' ').pop()}
          </span>
        ))}
        {recipe.ingredients.length > 3 && (
          <span className="px-3 py-1 rounded-full bg-slate-950 border border-slate-900 text-[8px] font-black uppercase tracking-widest text-slate-600">
            +{recipe.ingredients.length - 3} More
          </span>
        )}
      </div>
    </motion.div>
  );
}

