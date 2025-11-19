
import React, { useState, useRef } from 'react';
import { GameStatus, MoodType, GameStats, LevelConfig, CustomUserItem, ItemType, InputMode, Language } from '../types';
import { Play, RotateCcw, Star, Zap, BatteryCharging, Plus, X, Sparkles, MessageSquare, Camera, Upload, LayoutGrid, ArrowLeft, Trash2, MousePointer, Video, Loader2, ChevronRight } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import { suggestEmojiForText } from '../services/geminiService';

interface UIOverlayProps {
  status: GameStatus;
  inputMode: InputMode;
  stats: GameStats;
  customItems: CustomUserItem[];
  currentMood: MoodType;
  currentLevelConfig: LevelConfig;
  setCustomItems: (items: CustomUserItem[]) => void;
  onClearItems: () => void;
  onMoodSelect: (mood: MoodType) => void;
  onGenerateLevel: (prompt: string) => void;
  onGenerateLevelFromImage: (base64: string) => void;
  isGeneratingLevel: boolean;
  setInputMode: (mode: InputMode) => void;
  onStart: () => void;
  onRestart: () => void;
  onHome: () => void;
  onStealth: () => void;
  language: Language;
  isAiLimitReached: boolean;
  aiRemaining: number;
  aiDailyLimit: number;
}

const ANGRY_PRESETS = ['👹', '🤬', '😤', '💣', '💢', '🌋', '🕸️', '🔨', '📉', '🚮', '🧟', '🥀'];
const SAD_PRESETS = ['🌚', '🌧️', '💔', '🥀', '💧', '☂️', '🌫️', '📉', '🤕', '🕯️'];
const HAPPY_PRESETS = ['🐟', '🧋', '🍰', '📱', '🎮', '🛌', '🏖️', '💴', '🐱', '🐶', '🌈', '🍻', '🍟'];

const UIOverlay: React.FC<UIOverlayProps> = ({
  status,
  inputMode,
  stats,
  customItems,
  currentMood,
  currentLevelConfig,
  setCustomItems,
  onClearItems,
  onMoodSelect,
  onGenerateLevel,
  onGenerateLevelFromImage,
  isGeneratingLevel,
  setInputMode,
  onStart,
  onRestart,
  onHome,
  onStealth,
  language,
  isAiLimitReached,
  aiRemaining,
  aiDailyLimit
}) => {
    const [inputValue, setInputValue] = useState("");
    const [aiPrompt, setAiPrompt] = useState("");
    const [isResolvingEmoji, setIsResolvingEmoji] = useState(false);
    
    const [aiMode, setAiMode] = useState<'TEXT' | 'IMAGE'>('TEXT');
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const t = TRANSLATIONS[language];

    const getPresetsForMood = () => {
        if (currentMood === 'HAPPY') return HAPPY_PRESETS;
        if (currentMood === 'SAD') return SAD_PRESETS;
        return ANGRY_PRESETS;
    }

    const handleAddCustomItem = async (e?: React.FormEvent) => {
        e?.preventDefault();
        const text = inputValue.trim();
        if (!text || customItems.length >= 12) return;
        
        setIsResolvingEmoji(true);
        try {
            let emoji = await suggestEmojiForText(text);
            if (!emoji) {
                const presets = getPresetsForMood();
                emoji = presets[Math.floor(Math.random() * presets.length)];
            }
            setCustomItems([...customItems, { id: Date.now().toString(), text, emoji }]);
            setInputValue("");
        } catch (err) {
            const presets = getPresetsForMood();
            const emoji = presets[Math.floor(Math.random() * presets.length)];
            setCustomItems([...customItems, { id: Date.now().toString(), text, emoji }]);
            setInputValue("");
        } finally {
            setIsResolvingEmoji(false);
        }
    };

    const handleAddPreset = (item: ItemType) => {
        if (customItems.length >= 12) return;
        setCustomItems([...customItems, { id: `${item.name}-${Date.now()}`, text: item.name, emoji: item.emoji, color: item.color }]);
    };

    const handleAiGenerateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isAiLimitReached) return;
        if (aiMode === 'TEXT' && aiPrompt.trim()) {
            onGenerateLevel(aiPrompt.trim());
        } else if (aiMode === 'IMAGE' && selectedImage) {
            onGenerateLevelFromImage(selectedImage);
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSelectedImage(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const removeCustomItem = (index: number) => {
        const newItems = [...customItems];
        newItems.splice(index, 1);
        setCustomItems(newItems);
    };

  // --- RENDER: PLAYING HUD ---
  if (status === GameStatus.PLAYING) {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[2.5rem]">
        <div className="absolute top-6 right-6 pointer-events-auto z-50">
            <button onClick={onStealth} className="bg-black/40 hover:bg-black/60 backdrop-blur-md text-white/80 p-3 rounded-full transition-all group">
                <EyeOffIcon className="w-5 h-5" />
            </button>
        </div>

        <div className="absolute top-8 left-8 flex flex-col gap-3">
          <div className="flex items-center gap-4">
            <div className="bg-white/80 backdrop-blur-xl px-6 py-3 rounded-2xl shadow-lg border border-white/50 flex flex-col">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                    {currentLevelConfig.interactionType === 'COLLECT' ? t.score : t.rage}
                </span>
                <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-indigo-600 to-purple-600 leading-none mt-1">
                    {stats.ventValue}
                </span>
            </div>
            
            {stats.score > 50 && (
                 <div className="bg-orange-500 text-white px-4 py-2 rounded-full shadow-lg shadow-orange-500/30 flex items-center gap-2 font-bold text-sm animate-in slide-in-from-left-4">
                    <BatteryCharging className="w-4 h-4" />
                    {inputMode === 'CAMERA' ? stats.caloriesBurned.toFixed(1) : '0.1'} kcal
                 </div>
            )}
          </div>

          {stats.maxCombo > 1 && (
            <div className="self-start bg-yellow-400 text-yellow-900 px-4 py-2 rounded-xl shadow-lg shadow-yellow-400/30 border-2 border-white transform rotate-2 animate-bounce">
              <div className="flex items-center gap-1 font-black text-xl">
                <Zap className="w-5 h-5 fill-current" />
                x{stats.maxCombo}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- RENDER: MAIN MENU ---
  if (status === GameStatus.IDLE) {
    const moods: MoodType[] = ['ANGRY', 'SAD', 'HAPPY'];
    
    return (
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-900/90 to-black/90 backdrop-blur-sm rounded-[2.5rem]">
        <div className="w-full max-w-5xl animate-in zoom-in duration-500">
            <h1 className="text-5xl md:text-6xl font-black text-white text-center mb-2 tracking-tight">
              {t.subtitle}
            </h1>
            <p className="text-white/50 text-center mb-12 text-lg font-medium">{t.selectMode}</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {moods.map((mood) => {
                    // Use safe lookup since translations object structure is slightly different from keys
                    const moodConfig = t.modes[mood as keyof typeof t.modes];
                    return (
                    <button
                        key={mood}
                        onClick={() => onMoodSelect(mood)}
                        className={`relative group h-80 rounded-3xl transition-all duration-300 hover:-translate-y-2 overflow-hidden border border-white/10 shadow-2xl
                            ${mood === 'ANGRY' ? 'bg-gradient-to-b from-red-500/20 to-red-900/60 hover:shadow-red-500/20' :
                              mood === 'SAD' ? 'bg-gradient-to-b from-blue-500/20 to-blue-900/60 hover:shadow-blue-500/20' :
                              'bg-gradient-to-b from-teal-400/20 to-teal-900/60 hover:shadow-teal-400/20'
                            }`}
                    >
                        <div className="absolute inset-0 bg-noise opacity-10"></div>
                        <div className="absolute -bottom-10 -right-10 text-9xl opacity-20 group-hover:scale-110 transition-transform duration-500 rotate-12">
                             {mood === 'ANGRY' ? '🔥' : mood === 'SAD' ? '🌧️' : '🐟'}
                        </div>
                        
                        <div className="relative h-full flex flex-col items-center justify-center p-6 text-center z-10">
                            <div className="text-6xl mb-6 drop-shadow-lg filter group-hover:brightness-110 transition-all">
                                {mood === 'ANGRY' ? '😡' : mood === 'SAD' ? '😭' : '🤪'}
                            </div>
                            <h3 className="text-3xl font-black text-white mb-2">{moodConfig.label}</h3>
                            <p className="text-white/70 text-sm font-medium px-4 leading-relaxed">{moodConfig.desc}</p>
                            
                            <div className="mt-8 opacity-0 group-hover:opacity-100 transition-opacity bg-white/10 backdrop-blur px-4 py-2 rounded-full flex items-center gap-2 text-xs font-bold text-white uppercase tracking-widest border border-white/20">
                                {t.playNow} <ChevronRight className="w-3 h-3" />
                            </div>
                        </div>
                    </button>
                )})}
            </div>

            <button
                onClick={() => onMoodSelect('AI_GENERATED')}
                className="w-full relative h-24 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 transition-all hover:scale-[1.01] shadow-lg shadow-purple-500/20 group overflow-hidden"
            >
                 <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20"></div>
                 <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                 
                 <div className="relative flex items-center justify-between px-8 h-full">
                    <div className="flex items-center gap-6">
                        <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                            <Sparkles className="w-8 h-8 text-white" />
                        </div>
                        <div className="text-left">
                            <h3 className="text-xl font-black text-white">{t.modes.AI.label}</h3>
                            <p className="text-indigo-200 text-sm">{t.modes.AI.desc}</p>
                        </div>
                    </div>
                    <div className="bg-white text-indigo-600 px-5 py-2 rounded-lg font-bold text-sm flex items-center gap-2 shadow-md">
                        {t.tryAi} <Sparkles className="w-3 h-3" />
                    </div>
                 </div>
            </button>
        </div>
      </div>
    );
  }

  // --- RENDER: LOBBY ---
  if (status === GameStatus.LOBBY) {
      const isCollecting = currentLevelConfig.interactionType === 'COLLECT';
      const allPresets = currentLevelConfig.items.filter(i => !i.isBomb);
      const activeNames = new Set(customItems.map(c => c.text));
      const availablePresets = allPresets.filter(p => !activeNames.has(p.name));
      
      return (
        <div className="absolute inset-0 z-20 flex overflow-hidden rounded-[2.5rem]">
             <div className={`absolute inset-0 bg-gradient-to-br ${currentLevelConfig.gradient} opacity-90`}></div>
             <div className="absolute inset-0 backdrop-blur-xl bg-black/20"></div>

             <div className="relative z-10 w-full h-full flex flex-col md:flex-row p-6 gap-6">
                {/* Left Panel: Info */}
                <div className="w-full md:w-1/3 flex flex-col gap-4">
                    <div className="flex items-center gap-2 mb-2">
                        <button onClick={onHome} className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors border border-white/10">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <span className="text-white/50 text-xs font-bold uppercase tracking-widest">{t.configTitle}</span>
                    </div>
                    
                    <div className="flex-1 bg-white/10 border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-2xl backdrop-blur-md">
                        <div>
                            <div className="inline-block px-3 py-1 bg-white/20 rounded-lg text-xs font-bold text-white mb-4 border border-white/10">
                                {currentLevelConfig.label}
                            </div>
                            <h2 className="text-3xl font-black text-white leading-tight mb-4">
                                {currentLevelConfig.description}
                            </h2>
                           

                            {/* Input Toggle */}
                            <div className="bg-black/20 p-1.5 rounded-xl flex mb-6">
                                <button 
                                    onClick={() => setInputMode('MOUSE')}
                                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold transition-all ${inputMode === 'MOUSE' ? 'bg-white text-black shadow-sm' : 'text-white/50 hover:text-white'}`}
                                >
                                    <MousePointer className="w-4 h-4" /> {t.mouse}
                                </button>
                                <button 
                                    onClick={() => setInputMode('CAMERA')}
                                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold transition-all ${inputMode === 'CAMERA' ? 'bg-red-500 text-white shadow-sm' : 'text-white/50 hover:text-white'}`}
                                >
                                    <Video className="w-4 h-4" /> {t.camera}
                                </button>
                            </div>
                        </div>
                        
                        <button 
                            onClick={onStart}
                            disabled={customItems.length === 0}
                            className={`w-full py-5 rounded-2xl font-black text-xl flex items-center justify-center gap-3 shadow-lg transition-all transform active:scale-95
                                ${customItems.length > 0 
                                    ? 'bg-white text-black hover:bg-gray-100' 
                                    : 'bg-white/10 text-white/20 cursor-not-allowed'
                                }`}
                        >
                            {customItems.length > 0 ? (
                                <> <Play className="w-6 h-6 fill-black" /> {t.startGame} </>
                            ) : (
                                t.addItemsFirst
                            )}
                        </button>
                    </div>
                </div>

                {/* Right Panel: Items */}
                <div className="flex-1 bg-white/80 backdrop-blur-xl rounded-3xl p-6 flex flex-col shadow-2xl text-gray-800">
                    {currentMood === 'AI_GENERATED' ? (
                        <div className="flex flex-col h-full">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-black text-gray-800">{t.aiGenTitle}</h3>
                                <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
                                    <button onClick={() => setAiMode('TEXT')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${aiMode === 'TEXT' ? 'bg-white shadow text-indigo-600' : 'text-gray-500'}`}>{t.textMode}</button>
                                    <button onClick={() => setAiMode('IMAGE')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${aiMode === 'IMAGE' ? 'bg-white shadow text-indigo-600' : 'text-gray-500'}`}>{t.imageMode}</button>
                                </div>
                            </div>

                            <div className="mb-4 border border-dashed border-gray-300 rounded-2xl p-4 bg-white/70">
                                <div className="flex items-center justify-between text-sm font-bold text-gray-700">
                                    <span>{t.aiLimitTitle}</span>
                                    <span>{aiRemaining}/{aiDailyLimit}</span>
                                </div>
                                <p className={`text-xs mt-1 font-medium ${isAiLimitReached ? 'text-red-500' : 'text-gray-500'}`}>
                                    {isAiLimitReached ? t.aiLimitReached : `${t.aiLimitRemaining}: ${aiRemaining}`}
                                </p>
                            </div>
                            
                            <form onSubmit={handleAiGenerateSubmit} className="flex-1 flex flex-col gap-4">
                                {aiMode === 'TEXT' ? (
                                    <textarea 
                                        value={aiPrompt}
                                        onChange={(e) => setAiPrompt(e.target.value)}
                                        placeholder={t.aiPlaceholder}
                                        className="w-full h-40 bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 text-gray-700 focus:border-indigo-500 focus:bg-white focus:outline-none transition-all resize-none"
                                    />
                                ) : (
                                    <div className="flex-1 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => fileInputRef.current?.click()}>
                                        <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                                        {selectedImage ? (
                                            <img src={selectedImage} alt="Preview" className="h-full object-contain rounded-xl" />
                                        ) : (
                                            <div className="text-center text-gray-400">
                                                <Upload className="w-8 h-8 mx-auto mb-2" />
                                                <p>{t.uploadImage}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <button 
                                    type="submit" 
                                    disabled={isGeneratingLevel || isAiLimitReached}
                                    className={`py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors ${isAiLimitReached ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
                                >
                                    {isGeneratingLevel ? <Loader2 className="animate-spin" /> : <Sparkles />}
                                    {t.generate}
                                </button>
                            </form>
                        </div>
                    ) : (
                        <>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-black text-gray-800">
                                    {t.activeItems} <span className="text-gray-400 text-sm font-medium ml-2">{customItems.length}/12</span>
                                </h3>
                                {customItems.length > 0 && (
                                    <button onClick={onClearItems} className="text-red-500 hover:bg-red-50 p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors">
                                        <Trash2 className="w-4 h-4" /> {t.clear}
                                    </button>
                                )}
                            </div>

                            <div className="flex-1 bg-gray-50 rounded-2xl p-4 mb-4 overflow-y-auto content-start flex flex-wrap gap-2 border border-gray-100">
                                {customItems.length === 0 ? (
                                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 opacity-50">
                                        <LayoutGrid className="w-10 h-10 mb-2" />
                                        <p>{t.addItemsFirst}</p>
                                    </div>
                                ) : (
                                    customItems.map((item, idx) => (
                                        <div key={item.id} className="bg-white pl-3 pr-2 py-2 rounded-xl shadow-sm border border-gray-200 flex items-center gap-2 font-bold text-sm animate-in zoom-in-50 duration-200">
                                            <span>{item.emoji}</span>
                                            <span>{item.text}</span>
                                            <button onClick={() => removeCustomItem(idx)} className="text-gray-400 hover:text-red-500 ml-1"><X className="w-3 h-3" /></button>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="mb-4">
                                <form onSubmit={handleAddCustomItem} className="relative">
                                    <input 
                                        type="text" 
                                        value={inputValue}
                                        onChange={(e) => setInputValue(e.target.value)}
                                        placeholder={t.inputPlaceholder}
                                        className="w-full bg-gray-100 border-transparent focus:bg-white focus:border-gray-300 border-2 rounded-xl py-3 pl-4 pr-24 font-medium transition-all outline-none"
                                        maxLength={12}
                                    />
                                    <button 
                                        type="submit"
                                        disabled={!inputValue.trim() || isResolvingEmoji}
                                        className="absolute right-2 top-2 bottom-2 bg-black text-white rounded-lg px-4 font-bold text-xs flex items-center gap-1 disabled:opacity-50"
                                    >
                                        {isResolvingEmoji ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                                        {t.add}
                                    </button>
                                </form>
                            </div>

                            <div>
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{t.suggestions}</p>
                                <div className="flex flex-wrap gap-2 h-24 overflow-y-auto custom-scrollbar">
                                    {availablePresets.map(item => (
                                        <button 
                                            key={item.name}
                                            onClick={() => handleAddPreset(item)}
                                            className="bg-white border border-gray-200 hover:border-gray-400 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                                        >
                                            {item.emoji} {item.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>
             </div>
        </div>
      );
  }

  // --- RENDER: GAME OVER ---
  if (status === GameStatus.GAME_OVER) {
    const isCollecting = currentLevelConfig.interactionType === 'COLLECT';
    
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md rounded-[2.5rem]">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-10 duration-300">
              {/* Receipt Header */}
              <div className="bg-gray-900 text-white p-6 text-center relative overflow-hidden">
                   <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
                   <h2 className="text-3xl font-black uppercase tracking-tight">{t.sessionReport}</h2>
                   <p className="text-white/40 text-xs font-mono mt-1">{new Date().toLocaleDateString()} • {new Date().toLocaleTimeString()}</p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100">
                  <div className="p-4 text-center">
                      <div className="text-xs text-gray-400 font-bold uppercase mb-1">{isCollecting ? t.score : t.rage}</div>
                      <div className="text-2xl font-black text-gray-800">{stats.ventValue}</div>
                  </div>
                  <div className="p-4 text-center">
                      <div className="text-xs text-gray-400 font-bold uppercase mb-1">{t.energy}</div>
                      <div className="text-2xl font-black text-orange-500">{inputMode === 'CAMERA' ? stats.caloriesBurned.toFixed(1) : '0.1'}</div>
                  </div>
                  <div className="p-4 text-center">
                      <div className="text-xs text-gray-400 font-bold uppercase mb-1">{t.mood}</div>
                      <div className="text-2xl font-black text-green-500">+{stats.happinessIncrease}%</div>
                  </div>
              </div>

              {/* Action Buttons */}
              <div className="p-6 bg-gray-50">
                  <div className="flex gap-3">
                      <button 
                        onClick={onHome}
                        className="flex-1 py-3 rounded-xl font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-100 transition-colors"
                      >
                          {t.menu}
                      </button>
                      <button 
                        onClick={onRestart}
                        className="flex-[2] py-3 rounded-xl font-bold text-white bg-gray-900 hover:bg-black flex items-center justify-center gap-2 transition-colors shadow-lg"
                      >
                          <RotateCcw className="w-4 h-4" /> {t.playAgain}
                      </button>
                  </div>
              </div>
          </div>
      </div>
    );
  }

  return null;
};

function EyeOffIcon(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" />
        </svg>
    );
}

export default UIOverlay;
