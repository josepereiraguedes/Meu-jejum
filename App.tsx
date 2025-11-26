import React, { useState, useEffect, useRef } from 'react';
import { 
  Flame, 
  History, 
  User, 
  Play, 
  ChevronRight, 
  Trophy,
  Activity,
  Calendar,
  Zap,
  Clock,
  Plus,
  Settings,
  Camera,
  Trash2,
  Save,
  ArrowLeft,
  Scale,
  Download,
  Upload,
  TrendingUp,
  Target,
  Cloud,
  LogOut,
  AlertTriangle
} from 'lucide-react';
import CircularTimer from './components/CircularTimer';
import GeminiCoach from './components/GeminiCoach';
import StatsChart from './components/StatsChart';
import WaterTracker from './components/WaterTracker';
import WeightChart from './components/WeightChart';
import BadgeGrid from './components/BadgeGrid';
import CompletionModal from './components/CompletionModal';
import { FastSession, UserProfile, FastResult } from './types';
import { FASTING_STAGES, LEVELS, DEFAULT_MODES, INITIAL_USER, BADGES } from './constants';
import { StorageService, DailyWater } from './services/storage';
import { auth, signInWithGoogle, logout } from './services/firebase';
import { CloudService } from './services/cloud';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

function App() {
  // --- State ---
  const [activeTab, setActiveTab] = useState<'timer' | 'history' | 'profile' | 'settings'>('timer');
  const [currentFast, setCurrentFast] = useState<FastSession | null>(null);
  const [history, setHistory] = useState<FastSession[]>([]);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [selectedMode, setSelectedMode] = useState<number>(16);
  const [customHours, setCustomHours] = useState<number>(16);
  
  // Auth State
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  
  // Water State
  const [waterIntake, setWaterIntake] = useState<DailyWater>({ date: '', amount: 0, lastUpdated: Date.now() });
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [nextWaterReminder, setNextWaterReminder] = useState<string | null>(null);

  // Timer State
  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Settings/Profile State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [tempName, setTempName] = useState('');
  
  // Weight Input State
  const [showWeightInput, setShowWeightInput] = useState(false);
  const [newWeight, setNewWeight] = useState<string>('');

  // Modal State
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [lastFastResult, setLastFastResult] = useState<FastResult | null>(null);

  // Refs for logic
  const lastNotificationTimeRef = useRef<number>(0);

  // --- Effects ---

  // 1. Initial Load (Local) & Auth Listener
  useEffect(() => {
    // Load local data first for immediate UI
    const savedFast = StorageService.loadCurrentFast();
    const savedHistory = StorageService.loadHistory();
    const savedUser = StorageService.loadUser();
    const savedWater = StorageService.loadWater();

    setCurrentFast(savedFast);
    setHistory(savedHistory);
    setUser(savedUser);
    setWaterIntake(savedWater);
    setTempName(savedUser.name);

    if (savedFast && !savedFast.endTime) {
      const now = Date.now();
      const diff = Math.floor((now - savedFast.startTime) / 1000);
      setElapsed(diff);
      setSelectedMode(savedFast.targetDurationHours);
    }

    // Check notification permission
    if ('Notification' in window && Notification.permission === 'granted') {
      setNotificationsEnabled(true);
    }

    // Auth Listener
    if (auth) {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            setAuthUser(firebaseUser);
            if (firebaseUser) {
                // If user logs in, try to load cloud data
                handleCloudSync(firebaseUser.uid, true); // true = merge/pull
            }
        });
        return () => unsubscribe();
    }
  }, []);

  useEffect(() => {
    let interval: number;
    interval = window.setInterval(() => {
      if (currentFast && !currentFast.endTime && !isPaused) {
        setElapsed(prev => prev + 1);
      }
      checkHydrationStatus();
    }, 1000);
    return () => clearInterval(interval);
  }, [currentFast, isPaused, waterIntake, user]);

  // Persist to Cloud on changes if logged in
  useEffect(() => {
      if (authUser && !isSyncing) {
          const timeoutId = setTimeout(() => {
              CloudService.saveUserData(authUser.uid, {
                  user,
                  history,
                  water: waterIntake,
                  currentFast
              });
          }, 2000); // Debounce saves
          return () => clearTimeout(timeoutId);
      }
  }, [user, history, waterIntake, currentFast, authUser]);


  // --- Logic Implementations ---

  const handleCloudSync = async (uid: string, initialLoad = false) => {
    setIsSyncing(true);
    const cloudData = await CloudService.loadUserData(uid);
    
    if (cloudData) {
        // Simple Merge Strategy: Cloud wins if initial load, otherwise we might be overwriting
        // For a production app, you'd want smarter merging timestamps.
        if (initialLoad) {
            if (cloudData.user) {
                setUser(cloudData.user);
                setTempName(cloudData.user.name);
                StorageService.saveUser(cloudData.user);
            }
            if (cloudData.history) {
                setHistory(cloudData.history);
                StorageService.saveHistory(cloudData.history);
            }
            if (cloudData.water) {
                setWaterIntake(cloudData.water);
                StorageService.saveWater(cloudData.water);
            }
            if (cloudData.currentFast) {
                setCurrentFast(cloudData.currentFast);
                StorageService.saveCurrentFast(cloudData.currentFast);
                
                // Recalculate elapsed
                const now = Date.now();
                const diff = Math.floor((now - cloudData.currentFast.startTime) / 1000);
                setElapsed(Math.max(0, diff));
                setSelectedMode(cloudData.currentFast.targetDurationHours);
            }
        }
    } else {
        // If no cloud data, upload local data
        await CloudService.saveUserData(uid, {
            user, history, water: waterIntake, currentFast
        });
    }
    setIsSyncing(false);
  };

  const handleLogin = async () => {
      try {
          await signInWithGoogle();
          // Auth listener handles the rest
      } catch (error) {
          alert("Erro ao fazer login. Verifique o console ou a configuração do Firebase.");
      }
  };

  const handleLogout = async () => {
      await logout();
      setAuthUser(null);
      // Optional: clear local data on logout? For now, we keep it (Guest mode fallback)
  };


  const calculateHydrationMetrics = () => {
    const latestWeight = user.weightHistory.length > 0 
      ? user.weightHistory[user.weightHistory.length - 1].weight 
      : 72;
    
    const dailyWaterGoal = Math.ceil((latestWeight * 35) / 250) * 250;
    
    const cupsNeeded = Math.max(1, Math.ceil(dailyWaterGoal / 250));
    const intervalMinutes = Math.round((16 * 60) / cupsNeeded);
    
    return { dailyWaterGoal, intervalMinutes };
  };

  const checkHydrationStatus = () => {
    const { dailyWaterGoal, intervalMinutes } = calculateHydrationMetrics();
    const now = Date.now();
    const lastDrink = waterIntake.lastUpdated || now;
    const msSinceLastDrink = now - lastDrink;
    const intervalMs = intervalMinutes * 60 * 1000;

    const nextTimeMs = lastDrink + intervalMs;
    const nextDate = new Date(nextTimeMs);
    const timeString = nextDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    
    if (waterIntake.amount < dailyWaterGoal) {
      setNextWaterReminder(timeString);
    } else {
      setNextWaterReminder(null);
    }

    if (
      currentFast && 
      !currentFast.endTime &&
      !isPaused &&
      waterIntake.amount < dailyWaterGoal &&
      msSinceLastDrink > intervalMs
    ) {
      if (now - lastNotificationTimeRef.current > 15 * 60 * 1000) {
        sendNotification("Hora de se hidratar! 💧", "Beba um copo de água para manter seu jejum eficiente.");
        lastNotificationTimeRef.current = now;
      }
    }
  };

  const sendNotification = (title: string, body: string) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' });
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsEnabled(true);
        sendNotification("Notificações Ativadas", "Avisaremos quando beber água.");
      }
    }
  };

  // --- Handlers ---

  const handleStartFast = () => {
    const target = selectedMode === 0 ? customHours : selectedMode;
    const newFast: FastSession = {
      id: Date.now().toString(),
      startTime: Date.now(),
      targetDurationHours: target,
    };
    setCurrentFast(newFast);
    StorageService.saveCurrentFast(newFast);
    setElapsed(0);
    setIsPaused(false);
    
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  };

  const handleStopFast = () => {
    if (!currentFast) return;
    const endTime = Date.now();
    const actualDurationHours = elapsed / 3600;
    const completedFast: FastSession = { ...currentFast, endTime, actualDurationHours };
    const newHistory = [completedFast, ...history];
    setHistory(newHistory);
    StorageService.saveHistory(newHistory);
    
    const result = updateUserProgress(actualDurationHours, completedFast.targetDurationHours, completedFast);
    
    setLastFastResult(result);
    setShowCompletionModal(true);

    setCurrentFast(null);
    StorageService.saveCurrentFast(null);
    setElapsed(0);
  };

  const updateUserProgress = (hours: number, target: number, completedFast: FastSession): FastResult => {
    const isSuccess = hours >= target;
    const earnedXp = Math.floor(hours * 10) + (isSuccess ? 50 : 0);
    
    const newUser = { 
      ...user,
      badges: [...user.badges],
      weightHistory: [...user.weightHistory]
    };
    
    newUser.totalFasts += 1;
    newUser.totalHours += hours;
    newUser.xp += earnedXp;
    
    const nextLevel = LEVELS.find(l => l.level === user.level + 1);
    if (nextLevel && newUser.xp >= nextLevel.minXp) {
      newUser.level = nextLevel.level;
    }
    
    newUser.currentStreak = isSuccess ? newUser.currentStreak + 1 : 0;

    const newlyUnlockedBadges: string[] = [];
    BADGES.forEach(badge => {
      if (!newUser.badges.includes(badge.id)) {
        if (badge.condition(newUser, completedFast)) {
          newUser.badges.push(badge.id);
          newlyUnlockedBadges.push(badge.id);
        }
      }
    });

    setUser(newUser);
    StorageService.saveUser(newUser);

    return {
      duration: hours,
      target: target,
      xpEarned: earnedXp,
      newBadges: newlyUnlockedBadges
    };
  };

  const updateWater = (amount: number) => {
    const newAmount = Math.max(0, waterIntake.amount + amount);
    const newData = { date: waterIntake.date, amount: newAmount, lastUpdated: Date.now() };
    setWaterIntake(newData);
    StorageService.saveWater(newData);
  };

  const handleAddWeight = () => {
    if (!newWeight) return;
    const weightVal = parseFloat(newWeight.replace(',', '.'));
    if (isNaN(weightVal)) return;
    
    const newUser = { 
      ...user,
      weightHistory: [
        ...user.weightHistory,
        { date: new Date().toISOString(), weight: weightVal }
      ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    };

    setUser(newUser);
    StorageService.saveUser(newUser);
    setNewWeight('');
    setShowWeightInput(false);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const updatedUser = { ...user, avatarImage: base64String };
        setUser(updatedUser);
        StorageService.saveUser(updatedUser);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = () => {
    const updatedUser = { ...user, name: tempName };
    setUser(updatedUser);
    StorageService.saveUser(updatedUser);
    setActiveTab('profile');
  };

  const handleResetData = () => {
    if (confirm("Tem certeza? Isso apagará todo seu histórico e progresso.")) {
       localStorage.clear();
       window.location.reload();
    }
  };

  const handleExportData = () => {
    const data = {
      user: StorageService.loadUser(),
      history: StorageService.loadHistory(),
      water: StorageService.loadWater(),
      currentFast: StorageService.loadCurrentFast()
    };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meujejum_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        
        if (data.user) StorageService.saveUser(data.user);
        if (data.history) StorageService.saveHistory(data.history);
        if (data.water) StorageService.saveWater(data.water);
        if (data.currentFast) StorageService.saveCurrentFast(data.currentFast);
        
        alert("Dados importados com sucesso! O aplicativo será recarregado.");
        window.location.reload();
      } catch (error) {
        alert("Erro ao importar arquivo. Verifique se o formato está correto.");
        console.error(error);
      }
    };
    reader.readAsText(file);
  };

  // --- Render Prep ---

  const getCurrentStage = (hours: number) => {
    return FASTING_STAGES.find(s => hours >= s.startHour && (s.endHour === null || hours < s.endHour)) || FASTING_STAGES[0];
  };

  const currentLevelConfig = LEVELS.find(l => l.level === user.level) || LEVELS[0];
  const nextLevelConfig = LEVELS.find(l => l.level === user.level + 1);
  const elapsedHours = elapsed / 3600;
  const currentStage = getCurrentStage(elapsedHours);
  const progressToLevel = nextLevelConfig 
    ? ((user.xp - currentLevelConfig.minXp) / (nextLevelConfig.minXp - currentLevelConfig.minXp)) * 100 
    : 100;

  const { dailyWaterGoal } = calculateHydrationMetrics();

  // --- Views ---

  const renderTimerView = () => (
    <div className="flex flex-col gap-6 animate-fade-in pb-28">
      {/* Header Stats */}
      <div className="flex justify-between items-center bg-white/5 backdrop-blur-md p-4 rounded-3xl border border-white/10 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl shadow-lg shadow-indigo-500/20 overflow-hidden">
             {user.avatarImage ? (
                <img src={user.avatarImage} alt="User" className="w-full h-full object-cover" />
             ) : (
                currentLevelConfig.avatar
             )}
          </div>
          <div>
            <div className="text-[10px] text-indigo-300 font-bold uppercase tracking-widest">Nível {user.level}</div>
            <div className="font-bold text-white text-lg leading-tight">{user.name}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-slate-400 uppercase tracking-widest">Streak</div>
          <div className="font-bold text-emerald-400 flex items-center gap-1 justify-end text-lg">
            <Flame className="w-5 h-5 fill-emerald-400" />
            {user.currentStreak} <span className="text-sm font-normal text-slate-500">dias</span>
          </div>
        </div>
      </div>

      {/* Main Timer Area */}
      <div className="bg-[#0f1420] rounded-[2.5rem] p-8 border border-white/5 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>

        {!currentFast ? (
          <div className="flex flex-col items-center gap-6 relative z-10">
             <div className="text-center mb-2">
              <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Iniciar Jejum</h2>
              <p className="text-slate-400 text-sm">Escolha sua meta para hoje.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3 w-full">
              {DEFAULT_MODES.map((mode) => (
                <button
                  key={mode.value}
                  onClick={() => setSelectedMode(mode.value)}
                  className={`relative p-4 rounded-2xl text-center transition-all border group overflow-hidden ${
                    selectedMode === mode.value
                      ? 'bg-white/10 border-emerald-500/50 shadow-lg shadow-emerald-500/10'
                      : 'bg-white/5 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${mode.color} opacity-0 group-hover:opacity-5 transition-opacity`}></div>
                  {selectedMode === mode.value && (
                     <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
                  )}
                  
                  {mode.value === 0 ? (
                     <div className="flex flex-col items-center justify-center h-full gap-1">
                        <Plus className={`w-6 h-6 ${selectedMode === 0 ? 'text-white' : 'text-slate-400'}`} />
                        <div className={`text-sm font-medium ${selectedMode === 0 ? 'text-white' : 'text-slate-400'}`}>{mode.label}</div>
                     </div>
                  ) : (
                    <>
                      <div className={`font-bold text-2xl mb-1 ${selectedMode === mode.value ? 'text-white' : 'text-slate-300'}`}>
                        {mode.value}<span className="text-sm align-top opacity-60">h</span>
                      </div>
                      <div className="text-xs font-medium opacity-60 text-slate-400 uppercase tracking-wide">{mode.label.split(' ')[0]}</div>
                    </>
                  )}
                </button>
              ))}
            </div>

            {selectedMode === 0 && (
              <div className="w-full bg-slate-900/50 p-4 rounded-2xl border border-white/10 animate-fade-in">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-slate-300 font-medium">Duração:</span>
                  <span className="text-2xl font-bold text-white">{customHours}h</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="168" 
                  value={customHours}
                  onChange={(e) => setCustomHours(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-2">
                  <span>1h</span>
                  <span>7 dias</span>
                </div>
              </div>
            )}

            <button
              onClick={handleStartFast}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-900/40 flex items-center justify-center gap-3 transition-all active:scale-[0.98] mt-2 group"
            >
              <div className="p-1 rounded-full bg-white/20">
                <Play className="w-4 h-4 fill-white" />
              </div>
              INICIAR AGORA
            </button>
          </div>
        ) : (
          <CircularTimer 
            elapsedSeconds={elapsed} 
            totalSeconds={currentFast.targetDurationHours * 3600} 
            isActive={!isPaused}
            onToggle={() => setIsPaused(!isPaused)}
            onStop={handleStopFast}
          />
        )}
      </div>

      <WaterTracker 
        currentAmount={waterIntake.amount} 
        dailyGoal={dailyWaterGoal}
        isFasting={currentFast !== null}
        nextReminderTime={nextWaterReminder}
        notificationsEnabled={notificationsEnabled}
        onAdd={(amount) => updateWater(amount)} 
        onRemove={(amount) => updateWater(-amount)}
        onRequestPermission={requestNotificationPermission}
      />

      {currentFast && (
        <div className="bg-gradient-to-r from-[#1a1f2e] to-[#131722] border border-white/5 rounded-[2rem] p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <h3 className="font-medium text-slate-300 flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              Fase Biológica
            </h3>
            <span className={`text-[10px] font-bold px-3 py-1.5 rounded-full bg-white/5 border border-white/5 tracking-wide ${currentStage.color}`}>
              {currentStage.startHour}H — {currentStage.endHour ? `${currentStage.endHour}H` : '∞'}
            </span>
          </div>
          <div className="flex gap-5 items-center relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-4xl shadow-inner border border-white/5">
              {currentStage.emoji}
            </div>
            <div className="flex-1">
              <div className={`font-bold text-xl mb-1 ${currentStage.color} drop-shadow-sm`}>{currentStage.name}</div>
              <p className="text-sm text-slate-400 leading-relaxed font-medium">{currentStage.description}</p>
            </div>
          </div>
          {currentStage.endHour && (
            <div className="mt-6 relative z-10">
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full ${currentStage.color.replace('text', 'bg')} shadow-[0_0_10px_currentColor]`}
                  style={{ width: `${Math.min(100, ((elapsedHours - currentStage.startHour) / (currentStage.endHour - currentStage.startHour)) * 100)}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>
      )}

      {currentFast && (
        <GeminiCoach 
          currentHours={elapsedHours} 
          userLevelName={currentLevelConfig.name} 
        />
      )}
    </div>
  );

  const renderHistoryView = () => (
    <div className="flex flex-col gap-6 pb-28 animate-fade-in">
      <div className="bg-[#0f1420] border border-white/5 rounded-3xl p-6 shadow-xl">
        <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-emerald-400" />
          Últimos 7 dias
        </h2>
        <StatsChart history={history} />
      </div>

      <div className="bg-[#0f1420] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-white/5 bg-white/5 backdrop-blur-sm">
          <h3 className="font-bold text-slate-200">Histórico de Conquistas</h3>
        </div>
        <div className="divide-y divide-white/5">
          {history.length === 0 ? (
             <div className="p-10 text-center text-slate-500 text-sm">Nenhum jejum completado ainda.<br/>Comece hoje sua jornada!</div>
          ) : (
            history.map((session) => (
              <div key={session.id} className="p-5 flex items-center justify-between hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${
                    (session.actualDurationHours || 0) >= session.targetDurationHours 
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                      : 'bg-orange-500/10 border-orange-500/20 text-orange-500'
                  }`}>
                    {(session.actualDurationHours || 0) >= session.targetDurationHours ? <Zap className="w-4 h-4"/> : <Clock className="w-4 h-4"/>}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-200 font-bold text-sm">
                      {new Date(session.startTime).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(session.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className={`font-bold text-lg ${
                    (session.actualDurationHours || 0) >= session.targetDurationHours ? 'text-emerald-400' : 'text-orange-400'
                  }`}>
                    {session.actualDurationHours?.toFixed(1)}h
                  </span>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wide">Meta: {session.targetDurationHours}h</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderProfileView = () => (
    <div className="flex flex-col gap-6 pb-28 animate-fade-in px-1">
      <div className="relative w-full bg-[#0f1420] rounded-[2.5rem] p-6 border border-white/10 overflow-hidden shadow-2xl">
         <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[60px] -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
         <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[60px] translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>

         <div className="relative z-10 flex flex-col items-center">
            <div className="relative group mb-4">
              <div className="absolute -inset-1 bg-gradient-to-tr from-emerald-500 to-teal-500 rounded-full opacity-60 blur-sm group-hover:opacity-100 transition-opacity"></div>
              <div className="w-28 h-28 rounded-full bg-[#0f1420] relative flex items-center justify-center overflow-hidden border-2 border-slate-800">
                {user.avatarImage ? (
                  <img src={user.avatarImage} alt="User" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-6xl">{currentLevelConfig.avatar}</div>
                )}
              </div>
              <div className="absolute bottom-1 right-0 bg-emerald-500 text-[#050505] text-[10px] font-black px-2 py-0.5 rounded-md shadow-lg border border-white/20">
                LVL {user.level}
              </div>
            </div>
            
            <h2 className="text-3xl font-bold text-white mb-1 tracking-tight text-center">{user.name}</h2>
            <div className="flex items-center gap-2 mb-6">
              <span className="text-emerald-400 font-bold text-xs tracking-widest uppercase bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                {currentLevelConfig.name}
              </span>
            </div>

            <div className="w-full bg-black/40 rounded-2xl p-4 border border-white/5 backdrop-blur-sm">
               <div className="flex justify-between text-xs mb-2 font-bold text-slate-400 uppercase tracking-widest">
                 <span>XP Atual</span>
                 <span className="text-white">{user.xp} <span className="text-slate-600">/</span> {nextLevelConfig ? nextLevelConfig.minXp : 'MAX'}</span>
               </div>
               <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                 <div 
                   className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 shadow-[0_0_12px_rgba(52,211,153,0.4)] transition-all duration-1000 ease-out"
                   style={{ width: `${progressToLevel}%` }}
                 ></div>
               </div>
            </div>
         </div>
      </div>
      
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Jejuns Totais', value: user.totalFasts, icon: Zap, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
          { label: 'Horas Totais', value: user.totalHours.toFixed(0), icon: Clock, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
          { label: 'Maior Jejum', value: `${history.length > 0 ? Math.max(...history.map(h => h.actualDurationHours || 0)).toFixed(1) : 0}h`, icon: Trophy, color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
          { label: 'Streak Atual', value: user.currentStreak, icon: Flame, color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
        ].map((stat, i) => (
          <div key={i} className={`group p-4 rounded-2xl border ${stat.border} ${stat.bg} hover:bg-opacity-20 transition-all cursor-default`}>
             <div className="flex justify-between items-start mb-2">
               <stat.icon className={`w-5 h-5 ${stat.color}`} />
               <TrendingUp className={`w-3 h-3 ${stat.color} opacity-0 group-hover:opacity-50 transition-opacity`} />
             </div>
             <div className="text-2xl font-bold text-white mb-0.5">{stat.value}</div>
             <div className={`text-[10px] font-bold uppercase tracking-widest ${stat.color} opacity-80`}>{stat.label}</div>
          </div>
        ))}
      </div>

      <BadgeGrid unlockedBadgeIds={user.badges} />

      <div className="bg-[#131b2e] rounded-[2rem] p-1 border border-white/5 shadow-xl animate-fade-in overflow-hidden">
        <div className="bg-slate-900/50 p-4 border-b border-white/5 flex justify-between items-center backdrop-blur-md">
           <h3 className="font-bold text-white text-sm uppercase tracking-widest flex items-center gap-2 pl-2">
             <Target className="w-4 h-4 text-emerald-400" />
             Evolução Corporal
           </h3>
           <button 
             onClick={() => setShowWeightInput(!showWeightInput)}
             className="text-xs bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white px-3 py-1.5 rounded-lg font-bold transition-all border border-emerald-500/20"
           >
             {showWeightInput ? 'Cancelar' : '+ Registrar'}
           </button>
        </div>

        <div className="p-4">
          {showWeightInput && (
            <div className="flex gap-2 items-center mb-4 animate-fade-in">
              <input 
                type="text" 
                placeholder="Peso atual (kg)"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500 text-sm"
                autoFocus
              />
              <button 
                onClick={handleAddWeight}
                className="bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl font-bold px-4 text-sm"
              >
                Salvar
              </button>
            </div>
          )}
          <WeightChart data={user.weightHistory} />
        </div>
      </div>

      <button 
        onClick={() => {
           setTempName(user.name);
           setActiveTab('settings');
        }}
        className="mt-2 bg-white/5 text-slate-400 hover:text-white p-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-white/10 transition-colors border border-white/5 border-dashed"
      >
        <Settings className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-widest">Acessar Configurações</span>
      </button>
    </div>
  );

  const renderSettingsView = () => (
    <div className="flex flex-col gap-6 animate-fade-in pb-28">
       <div className="flex items-center gap-4 mb-2">
         <button 
           onClick={() => setActiveTab('profile')}
           className="p-3 bg-white/5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"
         >
           <ArrowLeft className="w-5 h-5" />
         </button>
         <h2 className="text-2xl font-bold text-white">Configurações</h2>
       </div>

       {/* Cloud Sync Section - NEW */}
       <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
          
          <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-widest mb-4 flex items-center gap-2 relative z-10">
              <Cloud className="w-4 h-4" /> Sincronização em Nuvem
          </h3>
          
          {!authUser ? (
             <div className="relative z-10">
                 <p className="text-sm text-indigo-100/80 mb-4">
                     Faça login para salvar seu progresso na nuvem e acessar de outros dispositivos. Nunca perca seus dados.
                 </p>
                 <button
                    onClick={handleLogin}
                    className="w-full bg-white text-indigo-900 hover:bg-indigo-50 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all"
                 >
                     <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="G" />
                     Entrar com Google
                 </button>
                 {!auth && (
                     <p className="text-[10px] text-indigo-400 mt-2 text-center bg-black/20 p-2 rounded-lg">
                         ⚠ Configuração do Firebase necessária no arquivo <code>firebase.ts</code>
                     </p>
                 )}
             </div>
          ) : (
              <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4 bg-black/20 p-3 rounded-xl">
                      {authUser.photoURL && <img src={authUser.photoURL} className="w-8 h-8 rounded-full" alt="User" />}
                      <div className="overflow-hidden">
                          <div className="text-sm font-bold text-white truncate">{authUser.displayName}</div>
                          <div className="text-xs text-indigo-300 truncate">{authUser.email}</div>
                      </div>
                  </div>
                  <div className="flex gap-2">
                      <button
                        disabled={isSyncing}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                         {isSyncing ? 'Sincronizando...' : 'Dados Sincronizados ✅'}
                      </button>
                      <button
                         onClick={handleLogout}
                         className="px-4 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-xl font-bold"
                         title="Sair"
                      >
                          <LogOut className="w-4 h-4" />
                      </button>
                  </div>
              </div>
          )}
       </div>

       <div className="bg-[#0f1420] border border-white/5 rounded-3xl p-6 shadow-xl">
         <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Editar Perfil</h3>
         
         <div className="flex flex-col items-center mb-8">
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-slate-800 ring-2 ring-white/10">
                {user.avatarImage ? (
                  <img src={user.avatarImage} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-slate-800 flex items-center justify-center text-4xl">
                    {currentLevelConfig.avatar}
                  </div>
                )}
              </div>
              <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-8 h-8 text-white" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-3">Toque para alterar a foto</p>
            <input 
              type="file" 
              ref={fileInputRef}
              className="hidden" 
              accept="image/*"
              onChange={handleFileChange}
            />
         </div>

         <div className="space-y-4">
           <div>
             <label className="text-xs font-bold text-slate-500 mb-2 block uppercase">Seu Nome</label>
             <input 
               type="text" 
               value={tempName}
               onChange={(e) => setTempName(e.target.value)}
               className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:outline-none focus:border-emerald-500 transition-colors"
               placeholder="Digite seu nome"
             />
           </div>
           
           <button 
             onClick={handleSaveProfile}
             className="w-full bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
           >
             <Save className="w-4 h-4" />
             Salvar Alterações
           </button>
         </div>
       </div>

       <div className="bg-[#0f1420] border border-white/5 rounded-3xl p-6 shadow-xl">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Dados & Backup (Manual)</h3>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={handleExportData}
              className="bg-slate-800 hover:bg-slate-700 border border-white/5 text-white p-4 rounded-xl font-bold flex flex-col items-center justify-center gap-2"
            >
              <Download className="w-6 h-6 text-emerald-400" />
              <span className="text-xs">Exportar JSON</span>
            </button>
            <button 
              onClick={() => importInputRef.current?.click()}
              className="bg-slate-800 hover:bg-slate-700 border border-white/5 text-white p-4 rounded-xl font-bold flex flex-col items-center justify-center gap-2"
            >
              <Upload className="w-6 h-6 text-blue-400" />
              <span className="text-xs">Importar JSON</span>
            </button>
            <input 
              type="file" 
              ref={importInputRef} 
              onChange={handleImportData} 
              accept=".json" 
              className="hidden" 
            />
          </div>
       </div>

       <div className="bg-rose-500/5 border border-rose-500/10 rounded-3xl p-6 shadow-xl">
         <h3 className="text-sm font-bold text-rose-400 uppercase tracking-widest mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Zona de Perigo
         </h3>
         <p className="text-slate-400 text-sm mb-4">
           Isso apagará permanentemente todo seu histórico de jejuns local. Se estiver logado, não apaga a nuvem.
         </p>
         <button 
           onClick={handleResetData}
           className="w-full bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 border border-rose-500/20 p-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
         >
           <Trash2 className="w-4 h-4" />
           Resetar Dados Locais
         </button>
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-slate-50 flex justify-center font-sans selection:bg-emerald-500/30">
      <div className="w-full max-w-md bg-[#050505] min-h-screen relative flex flex-col shadow-2xl overflow-hidden">
        
        <div className="fixed top-0 left-0 w-full h-96 bg-indigo-900/10 blur-[100px] pointer-events-none rounded-b-full"></div>

        <div className="px-6 pt-10 pb-4 flex justify-between items-center sticky top-0 z-30 bg-[#050505]/80 backdrop-blur-xl">
          <h1 className="text-2xl font-black tracking-tighter bg-gradient-to-r from-emerald-400 via-teal-200 to-indigo-400 bg-clip-text text-transparent">
            Meu Jejum<span className="text-emerald-500">.</span>
          </h1>
          <button 
            onClick={() => setActiveTab('profile')}
            className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors overflow-hidden relative"
          >
            {user.avatarImage ? (
               <img src={user.avatarImage} alt="User" className="w-full h-full object-cover" />
            ) : (
               <User className="w-5 h-5 text-slate-300" />
            )}
            {authUser && <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border border-black"></div>}
          </button>
        </div>

        <div className="flex-1 px-5 overflow-y-auto custom-scrollbar relative z-10">
          {activeTab === 'timer' && renderTimerView()}
          {activeTab === 'history' && renderHistoryView()}
          {activeTab === 'profile' && renderProfileView()}
          {activeTab === 'settings' && renderSettingsView()}
        </div>

        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 w-[calc(100%-2rem)] max-w-[400px] z-30">
          <div className="bg-white/10 backdrop-blur-xl border border-white/10 rounded-2xl p-1 shadow-2xl shadow-black/50">
            <div className="flex justify-around items-center h-16">
              {[
                { id: 'timer', icon: Flame, label: 'Jejum' },
                { id: 'history', icon: History, label: 'Histórico' },
                { id: 'profile', icon: Trophy, label: 'Perfil' },
              ].map((tab) => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex flex-col items-center justify-center w-full h-full rounded-xl transition-all duration-300 ${
                    activeTab === tab.id || (activeTab === 'settings' && tab.id === 'profile')
                      ? 'bg-gradient-to-b from-white/10 to-transparent text-emerald-400 shadow-inner' 
                      : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <tab.icon className={`w-6 h-6 mb-1 ${activeTab === tab.id || (activeTab === 'settings' && tab.id === 'profile') ? 'fill-emerald-400/20' : ''}`} />
                  <span className="text-[10px] font-bold tracking-wide">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {showCompletionModal && lastFastResult && (
          <CompletionModal 
            result={lastFastResult} 
            onClose={() => setShowCompletionModal(false)} 
          />
        )}

      </div>
    </div>
  );
}

export default App;