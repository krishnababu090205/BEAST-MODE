import { useCallback, useEffect, useMemo, useState } from 'react';
import { BeastHeroScroll } from './components/BeastHeroScroll.jsx';
import { BeastInfoSection } from './components/BeastInfoSection.jsx';
import { LevelUpModal } from './components/LevelUpModal.jsx';
import { Navbar, ToastStack } from './components/Navbar.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { useAutoMotion } from './hooks/useMotion.js';
import { Achievements } from './pages/Achievements.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { History } from './pages/History.jsx';
import { Login } from './pages/Login.jsx';
import { Profile } from './pages/Profile.jsx';
import { Settings } from './pages/Settings.jsx';
import { Signup } from './pages/Signup.jsx';
import { Workout } from './pages/Workout.jsx';
import { buildAchievementBaseline, evaluateAchievements } from './utils/achievementSystem.js';
import { getLevelInfo } from './utils/levelSystem.js';
import {
  clearAllLocalLogins,
  deleteWorkoutsByPlayer,
  encodeDemoSecret,
  generateUniquePlayerId,
  getActiveSessionPlayerId,
  getPlayerSettings,
  getPlayerStats,
  getStoredPlayers,
  getWorkoutsByPlayer,
  importWorkoutsForPlayer,
  removeStoredPlayerData,
  savePlayerSettings,
  savePlayerStats,
  saveStoredPlayers,
  saveWorkoutRecord,
  setActiveSessionPlayerId,
} from './utils/storage.js';
import {
  calculateWorkoutXp,
  createEmptyDailyStats,
  createInitialPlayerStats,
  DEFAULT_SETTINGS,
  estimateWorkoutCalories,
  EXERCISE_META,
  EXERCISE_TYPES,
  getLocalDateKey,
  PRESET_AVATARS,
  soundEffects,
} from './utils/xpSystem.js';

let toastCounter = 1;

function AuthenticatedShell({
  currentPlayer,
  onUpdateAvatar,
  onUpdateUsername,
  onLogout,
  onResetAllLogins,
  addToast,
}) {
  const playerId = currentPlayer.playerId;

  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedExercise, setSelectedExercise] = useState(EXERCISE_TYPES.PUSHUPS);
  const [stats, setStats] = useState(() => getPlayerStats(playerId));
  const [settings, setSettings] = useState(() => getPlayerSettings(playerId));
  const [workouts, setWorkouts] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [levelUpBanner, setLevelUpBanner] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme || 'emerald');
  }, [settings.theme]);

  useEffect(() => {
    let active = true;
    getWorkoutsByPlayer(playerId)
      .then((records) => {
        if (active) setWorkouts(records);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [playerId]);

  const updateSettings = useCallback(
    (patch) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        savePlayerSettings(playerId, next);
        return next;
      });
    },
    [playerId]
  );

  const handleSaveWorkout = useCallback(
    async ({
      sessionId,
      type,
      durationSec = 0,
      reps = 0,
      distanceKm = 0,
      steps = 0,
      runDistanceKm = 0,
      cycleDistanceKm = 0,
      moveMinutes = 0,
      heartPoints = 0,
      avgSpeedKmh = 0,
      paceLabel = null,
      verified = true,
    }) => {
      const currentStats = getPlayerStats(playerId);
      if (currentStats.awardedActivityIds.includes(sessionId)) {
        addToast({
          type: 'info',
          title: 'Already Recorded',
          message: 'Duplicate XP reward prevented for this session.',
        });
        return { ok: false, duplicate: true };
      }

      const xpEarned = calculateWorkoutXp({
        type,
        reps,
        distanceKm,
        steps,
        runDistanceKm,
        cycleDistanceKm,
        verified,
      });
      const calories = estimateWorkoutCalories({
        type,
        reps,
        distanceKm,
        steps,
        heartPoints,
      });
      const todayKey = getLocalDateKey();
      const currentDaily =
        currentStats.daily?.dateKey === todayKey
          ? { ...currentStats.daily }
          : createEmptyDailyStats(todayKey);

      const prevXp = currentStats.totalXp;
      let nextStats = {
        ...currentStats,
        totalXp: currentStats.totalXp + xpEarned,
        totalWorkouts: currentStats.totalWorkouts + 1,
        totalCalories: currentStats.totalCalories + calories,
        activeDates: currentStats.activeDates.includes(todayKey)
          ? currentStats.activeDates
          : [...currentStats.activeDates, todayKey],
        awardedActivityIds: [...currentStats.awardedActivityIds.slice(-499), sessionId],
        daily: {
          ...currentDaily,
          workouts: currentDaily.workouts + 1,
          xpEarned: currentDaily.xpEarned + xpEarned,
          calories: currentDaily.calories + calories,
        },
      };

      if (type === EXERCISE_TYPES.PUSHUPS) {
        nextStats.totalPushups += reps;
        nextStats.daily.pushups += reps;
      } else if (type === EXERCISE_TYPES.SQUATS) {
        nextStats.totalSquats += reps;
        nextStats.daily.squats += reps;
      } else if (type === EXERCISE_TYPES.SKIPPING) {
        nextStats.totalSkips += reps;
        nextStats.daily.skips += reps;
      } else if (type === EXERCISE_TYPES.RUNNING) {
        nextStats.totalRunKm = Number((nextStats.totalRunKm + distanceKm).toFixed(3));
        nextStats.daily.runKm = Number((nextStats.daily.runKm + distanceKm).toFixed(3));
      } else if (type === EXERCISE_TYPES.CYCLING) {
        nextStats.totalCycleKm = Number((nextStats.totalCycleKm + distanceKm).toFixed(3));
        nextStats.daily.cycleKm = Number((nextStats.daily.cycleKm + distanceKm).toFixed(3));
      } else if (type === EXERCISE_TYPES.WALKING) {
        nextStats.totalSteps += steps;
        nextStats.daily.steps += steps;
      } else if (type === EXERCISE_TYPES.AUTO_MOTION) {
        nextStats.totalSteps += steps;
        nextStats.daily.steps += steps;
        nextStats.totalMoveMinutes = (nextStats.totalMoveMinutes || 0) + moveMinutes;
        nextStats.totalHeartPoints = (nextStats.totalHeartPoints || 0) + heartPoints;
        nextStats.daily.moveMinutes = (nextStats.daily.moveMinutes || 0) + moveMinutes;
        nextStats.daily.heartPoints = (nextStats.daily.heartPoints || 0) + heartPoints;
        if (runDistanceKm > 0) {
          nextStats.totalRunKm = Number((nextStats.totalRunKm + runDistanceKm).toFixed(3));
          nextStats.daily.runKm = Number((nextStats.daily.runKm + runDistanceKm).toFixed(3));
        }
        if (cycleDistanceKm > 0) {
          nextStats.totalCycleKm = Number((nextStats.totalCycleKm + cycleDistanceKm).toFixed(3));
          nextStats.daily.cycleKm = Number((nextStats.daily.cycleKm + cycleDistanceKm).toFixed(3));
        }
      }

      const prevLevel = getLevelInfo(prevXp);
      const nextLevel = getLevelInfo(nextStats.totalXp);
      const { newlyUnlocked } = evaluateAchievements(
        nextStats,
        nextStats.unlockedAchievements
      );

      if (newlyUnlocked.length > 0) {
        const nowIso = new Date().toISOString();
        const unlockDates = { ...(nextStats.achievementUnlockDates || {}) };
        newlyUnlocked.forEach((ach) => {
          unlockDates[ach.id] = nowIso;
        });
        nextStats = {
          ...nextStats,
          unlockedAchievements: [
            ...new Set([...nextStats.unlockedAchievements, ...newlyUnlocked.map((a) => a.id)]),
          ],
          achievementUnlockDates: unlockDates,
        };
      }

      const meta = EXERCISE_META[type];
      if (xpEarned > 0) {
        soundEffects.xp(settings.soundEnabled);
        addToast({
          type: 'xp',
          title: `+${xpEarned} XP Earned`,
          message: `${meta?.name || type} session saved`,
        });
      }

      if (newlyUnlocked.length > 0) {
        soundEffects.achievement(settings.soundEnabled);
        newlyUnlocked.forEach((ach) => {
          addToast({
            type: 'achievement',
            title: `Achievement Unlocked: ${ach.title}`,
            message: ach.description,
            duration: 5500,
          });
        });
      }

      if (nextLevel.level > prevLevel.level) {
        soundEffects.levelUp(settings.soundEnabled);
        setLevelUpBanner(nextLevel);
        addToast({
          type: 'level',
          title: `Level Up! Level ${nextLevel.level} — ${nextLevel.title}`,
          message: `You reached ${nextLevel.title} rank!`,
          duration: 6000,
        });
      }

      savePlayerStats(playerId, nextStats);
      setStats(nextStats);

      const record = {
        id: sessionId,
        playerId,
        type,
        name: meta?.name || type,
        createdAt: new Date().toISOString(),
        dateKey: todayKey,
        durationSec,
        reps,
        distanceKm: Number(distanceKm.toFixed(3)),
        steps,
        avgSpeedKmh: Number(avgSpeedKmh.toFixed(1)),
        paceLabel,
        calories,
        xpEarned,
        verified,
      };

      await saveWorkoutRecord(record);
      setWorkouts((prev) => [record, ...prev.filter((w) => w.id !== record.id)]);

      addToast({
        type: 'success',
        title: `${meta?.name || 'Workout'} Completed`,
        message:
          xpEarned > 0
            ? `Saved to history (+${xpEarned} XP).`
            : 'Session logged (below minimum threshold for XP).',
      });

      return { ok: true, workout: record };
    },
    [addToast, playerId, settings.soundEnabled]
  );

  const handleResetProgress = useCallback(async () => {
    const fresh = createInitialPlayerStats();
    savePlayerStats(playerId, fresh);
    setStats(fresh);
    await deleteWorkoutsByPlayer(playerId);
    setWorkouts([]);
    setLevelUpBanner(null);
    addToast({
      type: 'info',
      title: 'Progress Reset',
      message: 'All local XP, levels, achievements, and workout logs were cleared.',
    });
  }, [addToast, playerId]);

  const handleResetHistory = useCallback(async () => {
    await deleteWorkoutsByPlayer(playerId);
    setWorkouts([]);
    const current = getPlayerStats(playerId);
    const updated = { ...current, awardedActivityIds: [] };
    savePlayerStats(playerId, updated);
    setStats(updated);
    addToast({
      type: 'info',
      title: 'Workout History Reset',
      message: 'All saved workout history logs were cleared.',
    });
  }, [addToast, playerId]);

  const handleResetAchievements = useCallback(() => {
    const current = getPlayerStats(playerId);
    const updated = {
      ...current,
      unlockedAchievements: [],
      achievementUnlockDates: {},
      achievementBaseline: buildAchievementBaseline(current),
    };
    savePlayerStats(playerId, updated);
    setStats(updated);
    addToast({
      type: 'info',
      title: 'Achievements Reset',
      message: 'Achievement badges and unlock history were reset.',
    });
  }, [addToast, playerId]);

  const handleExportData = useCallback(() => {
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      app: 'BEASTMODE',
      player: {
        playerId: currentPlayer.playerId,
        username: currentPlayer.username,
        avatarId: currentPlayer.avatarId,
        joinedAt: currentPlayer.joinedAt,
      },
      stats,
      settings,
      workouts,
    };
  }, [currentPlayer, settings, stats, workouts]);

  const handleImportData = useCallback(
    async (payload) => {
      if (
        !payload ||
        (payload.app !== 'BEASTMODE' && payload.app !== 'REAL LIFE FITNESS RPG') ||
        !payload.stats
      ) {
        return { ok: false, error: 'Invalid BEASTMODE JSON backup file.' };
      }

      const base = createInitialPlayerStats();
      const todayKey = getLocalDateKey();
      const importedDaily =
        payload.stats.daily?.dateKey === todayKey
          ? { ...createEmptyDailyStats(todayKey), ...payload.stats.daily }
          : createEmptyDailyStats(todayKey);

      const mergedStats = { ...base, ...payload.stats, daily: importedDaily };
      savePlayerStats(playerId, mergedStats);
      setStats(mergedStats);

      if (payload.settings) {
        const nextSettings = { ...DEFAULT_SETTINGS, ...payload.settings };
        savePlayerSettings(playerId, nextSettings);
        setSettings(nextSettings);
      }

      if (Array.isArray(payload.workouts)) {
        await deleteWorkoutsByPlayer(playerId);
        await importWorkoutsForPlayer(playerId, payload.workouts);
        const refreshed = await getWorkoutsByPlayer(playerId);
        setWorkouts(refreshed);
      }

      addToast({
        type: 'success',
        title: 'Backup Imported',
        message: 'Player progress and workout history restored locally.',
      });

      return { ok: true };
    },
    [addToast, playerId]
  );

  const autoMotion = useAutoMotion({
    onError: (msg) =>
      addToast({ type: 'error', title: 'Auto Motion Unavailable', message: msg }),
  });

  const handleStartAutoMotion = useCallback(
    async (opts) => {
      const ok = await autoMotion.start(opts);
      if (ok) {
        addToast({
          type: 'info',
          title: 'Auto Motion Tracker Started',
          message: 'Passively classifying Walking, Running & Cycling while this tab is open.',
        });
      }
    },
    [addToast, autoMotion]
  );

  const handleStopAndSaveAutoMotion = useCallback(async () => {
    const snap = autoMotion.snapshot;
    const durationSec = autoMotion.elapsedSec;
    const sessionId = autoMotion.sessionIdRef.current || `auto_motion-${Date.now()}`;
    autoMotion.stop();

    if (snap.steps <= 0 && snap.distanceKm < 0.01 && snap.activeSeconds < 10) {
      addToast({
        type: 'info',
        title: 'Auto Motion Stopped',
        message: 'No verified physical movement detected, so 0 XP was awarded.',
      });
      return;
    }

    await handleSaveWorkout({
      sessionId,
      type: EXERCISE_TYPES.AUTO_MOTION,
      durationSec,
      steps: snap.steps,
      distanceKm: snap.distanceKm,
      runDistanceKm: snap.runDistanceKm,
      cycleDistanceKm: snap.cycleDistanceKm,
      moveMinutes: snap.moveMinutes,
      heartPoints: snap.heartPoints,
      verified: true,
    });
  }, [addToast, autoMotion, handleSaveWorkout]);

  const levelInfo = useMemo(() => getLevelInfo(stats.totalXp), [stats.totalXp]);
  const achievementState = useMemo(
    () => evaluateAchievements(stats, stats.unlockedAchievements),
    [stats]
  );

  const handleLaunchExercise = (exerciseType) => {
    setSelectedExercise(exerciseType);
    setActiveTab('workout');
  };

  return (
    <div className="flex min-h-dvh bg-[#090D0B] text-[#ECF7F0]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentPlayer={currentPlayer}
        levelInfo={levelInfo}
        totalXp={stats.totalXp}
        onLogout={onLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          currentPlayer={currentPlayer}
          levelInfo={levelInfo}
          onLogout={onLogout}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          {activeTab === 'dashboard' && (
            <Dashboard
              currentPlayer={currentPlayer}
              stats={stats}
              levelInfo={levelInfo}
              achievements={achievementState.statuses}
              workouts={workouts}
              streakDays={achievementState.streakDays}
              settings={settings}
              autoMotion={autoMotion}
              onStopAndSaveAutoMotion={handleStopAndSaveAutoMotion}
              onNavigateTab={setActiveTab}
              onLaunchExercise={handleLaunchExercise}
            />
          )}

          {activeTab === 'workout' && (
            <Workout
              selectedExercise={selectedExercise}
              onSelectExercise={setSelectedExercise}
              stats={stats}
              settings={settings}
              autoMotion={autoMotion}
              onStartAutoMotion={handleStartAutoMotion}
              onStopAndSaveAutoMotion={handleStopAndSaveAutoMotion}
              onToast={addToast}
              onSaveWorkout={handleSaveWorkout}
            />
          )}

          {activeTab === 'history' && (
            <History
              workouts={workouts}
              loadingHistory={loadingHistory}
              onResetHistory={handleResetHistory}
            />
          )}

          {activeTab === 'achievements' && (
            <Achievements
              achievements={achievementState.statuses}
              stats={stats}
              onResetAchievements={handleResetAchievements}
            />
          )}

          {activeTab === 'profile' && (
            <Profile
              currentPlayer={currentPlayer}
              stats={stats}
              levelInfo={levelInfo}
              achievements={achievementState.statuses}
              onUpdateAvatar={onUpdateAvatar}
              onUpdateUsername={onUpdateUsername}
              onLogout={onLogout}
              onToast={addToast}
            />
          )}

          {activeTab === 'settings' && (
            <Settings
              settings={settings}
              onUpdateSettings={updateSettings}
              onResetProgress={handleResetProgress}
              onResetHistory={handleResetHistory}
              onResetAchievements={handleResetAchievements}
              onResetLogins={onResetAllLogins}
              onExportData={handleExportData}
              onImportData={handleImportData}
              onToast={addToast}
            />
          )}
        </main>
      </div>

      <LevelUpModal
        levelUpBanner={levelUpBanner}
        onDismiss={() => setLevelUpBanner(null)}
      />
    </div>
  );
}

export default function App() {
  const [players, setPlayers] = useState(() => getStoredPlayers());
  const [currentPlayer, setCurrentPlayer] = useState(() => {
    const activeId = getActiveSessionPlayerId();
    if (!activeId) return null;
    return getStoredPlayers().find((p) => p.playerId === activeId) || null;
  });
  const [authView, setAuthView] = useState('login');
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    saveStoredPlayers(players);
  }, [players]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, type = 'info', duration = 4200 }) => {
      const id = `toast-${Date.now()}-${toastCounter++}`;
      setToasts((prev) => [{ id, title, message, type }, ...prev].slice(0, 5));
      if (duration > 0) {
        window.setTimeout(() => dismissToast(id), duration);
      }
    },
    [dismissToast]
  );

  const handleSignup = ({ username, password, avatarId }) => {
    const trimmed = username.trim();
    if (trimmed.length < 3) {
      return { ok: false, error: 'Username must be at least 3 characters.' };
    }
    if (!password || password.length < 4) {
      return { ok: false, error: 'Password must be at least 4 characters.' };
    }
    if (players.some((p) => p.username.toLowerCase() === trimmed.toLowerCase())) {
      return { ok: false, error: 'That username already exists on this device.' };
    }

    const validAvatar =
      PRESET_AVATARS.find((a) => a.id === avatarId)?.id || PRESET_AVATARS[0].id;
    const newPlayer = {
      playerId: generateUniquePlayerId(players),
      username: trimmed,
      secret: encodeDemoSecret(password),
      avatarId: validAvatar,
      joinedAt: new Date().toISOString(),
    };

    const nextPlayers = [...players, newPlayer];
    setPlayers(nextPlayers);
    saveStoredPlayers(nextPlayers);
    setActiveSessionPlayerId(newPlayer.playerId);
    setCurrentPlayer(newPlayer);
    return { ok: true, player: newPlayer };
  };

  const handleLogin = ({ username, password }) => {
    const trimmed = username.trim();
    const target = players.find(
      (p) =>
        p.username.toLowerCase() === trimmed.toLowerCase() ||
        p.playerId.toLowerCase() === trimmed.toLowerCase()
    );
    if (!target) {
      return { ok: false, error: 'No local profile found with that username or Player ID.' };
    }
    if (target.secret !== encodeDemoSecret(password || '')) {
      return { ok: false, error: 'Incorrect password for this local profile.' };
    }

    setActiveSessionPlayerId(target.playerId);
    setCurrentPlayer(target);
    return { ok: true };
  };

  const handleLogout = () => {
    setActiveSessionPlayerId(null);
    setCurrentPlayer(null);
    setAuthView('login');
  };

  const handleRemovePlayer = async (targetPlayerId) => {
    await removeStoredPlayerData(targetPlayerId);
    setPlayers((prev) => prev.filter((p) => p.playerId !== targetPlayerId));
    if (currentPlayer?.playerId === targetPlayerId) {
      setCurrentPlayer(null);
    }
    addToast({
      type: 'info',
      title: 'Profile Removed',
      message: 'Removed saved local login profile.',
    });
  };

  const handleResetAllLogins = async () => {
    const ids = players.map((p) => p.playerId);
    await clearAllLocalLogins(ids);
    setPlayers([]);
    setCurrentPlayer(null);
    setAuthView('login');
    addToast({
      type: 'info',
      title: 'Logins Reset',
      message: 'All saved local login profiles and sessions were cleared.',
    });
  };

  const handleUpdateAvatar = (avatarId) => {
    if (!currentPlayer) return;
    const validAvatar =
      PRESET_AVATARS.find((a) => a.id === avatarId)?.id || PRESET_AVATARS[0].id;
    const updated = { ...currentPlayer, avatarId: validAvatar };
    setCurrentPlayer(updated);
    setPlayers((prev) =>
      prev.map((p) => (p.playerId === currentPlayer.playerId ? updated : p))
    );
  };

  const handleUpdateUsername = (newUsername) => {
    if (!currentPlayer) return { ok: false, error: 'Not signed in.' };
    const trimmed = newUsername.trim();
    if (trimmed.length < 3) {
      return { ok: false, error: 'Username must be at least 3 characters.' };
    }
    const conflict = players.find(
      (p) =>
        p.playerId !== currentPlayer.playerId &&
        p.username.toLowerCase() === trimmed.toLowerCase()
    );
    if (conflict) {
      return { ok: false, error: 'Username already taken on this device.' };
    }
    const updated = { ...currentPlayer, username: trimmed };
    setCurrentPlayer(updated);
    setPlayers((prev) =>
      prev.map((p) => (p.playerId === currentPlayer.playerId ? updated : p))
    );
    return { ok: true };
  };

  const scrollToArena = useCallback((view) => {
    if (view) setAuthView(view);
    window.requestAnimationFrame(() => {
      document.getElementById('auth-arena')?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  return (
    <>
      {!currentPlayer ? (
        <div>
          <BeastHeroScroll
            onStartLogin={() => scrollToArena('login')}
            onStartSignup={() => scrollToArena('signup')}
          />
          <BeastInfoSection
            onStartLogin={() => scrollToArena('login')}
            onStartSignup={() => scrollToArena('signup')}
          />
          <div id="auth-arena">
            {authView === 'signup' ? (
              <Signup onSignup={handleSignup} onGoLogin={() => setAuthView('login')} />
            ) : (
              <Login
                players={players}
                onLogin={handleLogin}
                onRemovePlayer={handleRemovePlayer}
                onResetLogins={handleResetAllLogins}
                onGoSignup={() => setAuthView('signup')}
              />
            )}
          </div>
        </div>
      ) : (
      <AuthenticatedShell
        key={currentPlayer.playerId}
        currentPlayer={currentPlayer}
        onUpdateAvatar={handleUpdateAvatar}
        onUpdateUsername={handleUpdateUsername}
        onLogout={handleLogout}
        onResetAllLogins={handleResetAllLogins}
        addToast={addToast}
      />
      )}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
