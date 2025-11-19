
import React, { useState, useCallback, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import UIOverlay from './components/UIOverlay';
import StealthScreen from './components/StealthScreen';
import { GameStatus, MoodType, GameStats, LevelConfig, CustomUserItem, InputMode, Language } from './types';
import { generateLevelFromPrompt, generateLevelFromImage } from './services/geminiService';
import { getMoodConfigs, TRANSLATIONS } from './constants';
import { Globe } from 'lucide-react';

const AI_USAGE_KEY = 'mood_slicer_ai_usage';
const AI_DAILY_LIMIT = 2;
const getTodayString = () => new Date().toISOString().split('T')[0];

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.IDLE);
  const [language, setLanguage] = useState<Language>('zh');
  const [currentMood, setCurrentMood] = useState<MoodType>('ANGRY');
  const [currentLevelConfig, setCurrentLevelConfig] = useState<LevelConfig>(getMoodConfigs('zh')['ANGRY']);
  const [inputMode, setInputMode] = useState<InputMode>('MOUSE'); 
  
  const [stats, setStats] = useState<GameStats>({
      score: 0,
      maxCombo: 0,
      caloriesBurned: 0,
      ventValue: 0,
      happinessIncrease: 0,
      slicedItemCounts: {}
  });
  
  const [moodCustomItems, setMoodCustomItems] = useState<Record<string, CustomUserItem[]>>({});
  const [isStealthMode, setIsStealthMode] = useState(false);
  const [isGeneratingLevel, setIsGeneratingLevel] = useState(false);
  const [aiUsage, setAiUsage] = useState<{ date: string; count: number }>({ date: '', count: 0 });

  const currentCustomItems = moodCustomItems[currentMood] || [];
  const todayString = getTodayString();
  const aiCountForToday = aiUsage.date === todayString ? aiUsage.count : 0;
  const isAiLimitReached = aiCountForToday >= AI_DAILY_LIMIT;
  const aiRemaining = Math.max(AI_DAILY_LIMIT - aiCountForToday, 0);

  // Update level config when language changes, unless it's AI generated (which is static for now until regenerated)
  useEffect(() => {
      if (currentMood !== 'AI_GENERATED') {
          const configs = getMoodConfigs(language);
          setCurrentLevelConfig(configs[currentMood]);
      }
  }, [language, currentMood]);

  // Load AI usage info from localStorage on mount
  useEffect(() => {
      if (typeof window === 'undefined') return;
      const stored = window.localStorage.getItem(AI_USAGE_KEY);
      const today = getTodayString();
      if (stored) {
          try {
              const parsed = JSON.parse(stored);
              if (parsed.date === today) {
                  setAiUsage(parsed);
                  return;
              }
          } catch (e) {
              console.warn('Failed to parse AI usage cache', e);
          }
      }
      const initialUsage = { date: today, count: 0 };
      window.localStorage.setItem(AI_USAGE_KEY, JSON.stringify(initialUsage));
      setAiUsage(initialUsage);
  }, []);

  const incrementAiUsage = () => {
      const today = getTodayString();
      setAiUsage(prev => {
          const nextCount = prev.date === today ? prev.count + 1 : 1;
          const next = { date: today, count: nextCount };
          if (typeof window !== 'undefined') {
              window.localStorage.setItem(AI_USAGE_KEY, JSON.stringify(next));
          }
          return next;
      });
  };

  const handleSetCustomItems = (items: CustomUserItem[]) => {
      setMoodCustomItems(prev => ({ ...prev, [currentMood]: items }));
  };

  const handleClearItems = () => {
      setMoodCustomItems(prev => ({ ...prev, [currentMood]: [] }));
  };

  // Boss Key
  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          if (e.key === 'Escape') {
              setIsStealthMode(prev => !prev);
          }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleStealthToggle = () => setIsStealthMode(true);
  const handleStealthRestore = () => setIsStealthMode(false);

  const handleMoodSelect = (mood: MoodType) => {
      setCurrentMood(mood);
      if (mood !== 'AI_GENERATED') {
          const configs = getMoodConfigs(language);
          setCurrentLevelConfig(configs[mood]);
          setStatus(GameStatus.LOBBY); 
      } else {
          setStatus(GameStatus.LOBBY);
      }
  };

  const handleGenerateLevel = async (prompt: string) => {
      if (isAiLimitReached) return;
      setIsGeneratingLevel(true);
      try {
          const config = await generateLevelFromPrompt(prompt, language);
          setCurrentLevelConfig(config);
          
          const aiItems: CustomUserItem[] = config.items
             .filter(item => !item.isBomb)
             .map(item => ({
                 id: `ai-${item.name}-${Math.random()}`,
                 text: item.name,
                 emoji: item.emoji,
                 color: item.color
             }));
          
          setMoodCustomItems(prev => ({ ...prev, 'AI_GENERATED': aiItems }));

      } catch (e) {
          console.error("Failed to generate level", e);
      } finally {
          setIsGeneratingLevel(false);
          incrementAiUsage();
      }
  };

  const handleGenerateLevelFromImage = async (base64Image: string) => {
      if (isAiLimitReached) return;
      setIsGeneratingLevel(true);
      try {
          const config = await generateLevelFromImage(base64Image, language);
          setCurrentLevelConfig(config);
          
           const aiItems: CustomUserItem[] = config.items
             .filter(item => !item.isBomb)
             .map(item => ({
                 id: `ai-${item.name}-${Math.random()}`,
                 text: item.name,
                 emoji: item.emoji,
                 color: item.color
             }));
          
          setMoodCustomItems(prev => ({ ...prev, 'AI_GENERATED': aiItems }));

      } catch (e) {
          console.error("Failed to generate level from image", e);
      } finally {
          setIsGeneratingLevel(false);
          incrementAiUsage();
      }
  };

  const handleStart = () => {
    setStats({
        score: 0,
        maxCombo: 0,
        caloriesBurned: 0,
        ventValue: 0,
        happinessIncrease: 0,
        slicedItemCounts: {}
    });
    setStatus(GameStatus.PLAYING);
  };

  const handleBackToMenu = () => {
    setStats({
        score: 0,
        maxCombo: 0,
        caloriesBurned: 0,
        ventValue: 0,
        happinessIncrease: 0,
        slicedItemCounts: {}
    });
    setStatus(GameStatus.IDLE);
  };

  const handleStatsUpdate = useCallback((newStats: GameStats) => {
    setStats(newStats);
  }, []);

  const handleGameOver = useCallback(async () => {
    setStatus(GameStatus.GAME_OVER);
  }, []);

  const toggleLanguage = () => {
      setLanguage(prev => prev === 'zh' ? 'en' : 'zh');
  };

  // Background gradient logic
  const getBackgroundClass = () => {
      if (status === GameStatus.IDLE) return 'bg-slate-100'; // Clean start
      return currentLevelConfig.gradient;
  };

  return (
    <>
    {isStealthMode && (
        <div onDoubleClick={handleStealthRestore} className="fixed inset-0 z-[9999]">
            <StealthScreen />
        </div>
    )}

    <div className={`min-h-screen w-full flex items-center justify-center p-4 overflow-hidden font-sans selection:bg-indigo-500 selection:text-white relative transition-colors duration-1000 ${getBackgroundClass()}`}>
      
      {/* Animated Mesh Background Effect */}
      <div className="absolute inset-0 opacity-50 pointer-events-none">
         <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-purple-400/30 blur-[100px] animate-[pulse_8s_ease-in-out_infinite]"></div>
         <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-blue-400/30 blur-[100px] animate-[pulse_10s_ease-in-out_infinite_reverse]"></div>
      </div>

      <div className="w-full flex flex-col items-center max-w-[1400px] relative z-10">
        
        {/* Language Toggle */}
        <button 
            onClick={toggleLanguage}
            className="absolute top-0 right-4 z-50 bg-white/20 backdrop-blur-md border border-white/20 p-2 rounded-full text-slate-800 font-bold hover:bg-white/40 transition-all shadow-sm flex items-center gap-2 px-4"
        >
            <Globe className="w-4 h-4" />
            {language === 'zh' ? 'CN' : 'EN'}
        </button>

        <div className={`mb-6 text-center transition-all duration-500 ${status === GameStatus.PLAYING ? 'opacity-0 -translate-y-10' : 'opacity-100'}`}>
          <h1 className="text-4xl font-black text-slate-800 tracking-tight drop-shadow-sm uppercase">
             {TRANSLATIONS[language].title}
          </h1>
          <div className="h-1 w-12 bg-indigo-500 mx-auto mt-2 rounded-full"></div>
        </div>

        {/* Floating Glass Portal Container */}
        <div className={`relative w-full max-w-[1024px] aspect-[4/3] rounded-[2.5rem] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.2)] bg-white border-[6px] border-white/50 ring-1 ring-black/5 transition-all duration-500 ${status === GameStatus.PLAYING ? 'scale-105' : 'hover:shadow-[0_50px_100px_-20px_rgba(0,0,0,0.25)]'}`}>
          <GameCanvas 
            status={status}
            inputMode={inputMode}
            levelConfig={currentLevelConfig}
            customItems={currentCustomItems}
            onStatsUpdate={handleStatsUpdate}
            onGameOver={handleGameOver}
            language={language}
          />
          <UIOverlay 
            status={status}
            inputMode={inputMode}
            stats={stats}
            customItems={currentCustomItems}
            currentMood={currentMood}
            currentLevelConfig={currentLevelConfig}
            setCustomItems={handleSetCustomItems}
            onClearItems={handleClearItems}
            onMoodSelect={handleMoodSelect}
            onGenerateLevel={handleGenerateLevel}
            onGenerateLevelFromImage={handleGenerateLevelFromImage}
            isGeneratingLevel={isGeneratingLevel}
            setInputMode={setInputMode}
            onStart={handleStart}
            onRestart={handleStart}
            onHome={handleBackToMenu}
            onStealth={handleStealthToggle}
            language={language}
            isAiLimitReached={isAiLimitReached}
            aiRemaining={aiRemaining}
            aiDailyLimit={AI_DAILY_LIMIT}
          />
        </div>
      </div>
    </div>
    </>
  );
};

export default App;
