import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  Camera,
  Lock,
  LogIn,
  MapPin,
  RotateCcw,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { PRESET_AVATARS } from '../utils/xpSystem.js';

export function Login({ players, onLogin, onRemovePlayer, onResetLogins, onGoSignup }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [confirmResetLogins, setConfirmResetLogins] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = onLogin({ username, password });
    if (!res.ok) setError(res.error);
  };

  return (
    <div className="min-h-dvh bg-[#090D0B] px-4 py-8 text-[#ECF7F0] sm:px-6 lg:py-14">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-12">
        {/* Welcome Panel */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-[#A5FF75]/18 bg-[#0E1511] p-6 sm:p-8 lg:col-span-7"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#A5FF75]/30 bg-[#131D17] px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#A5FF75]">
            <Activity className="h-3.5 w-3.5" />
            Real-World Movement • Zero Fake XP
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#ECF7F0] sm:text-4xl">
            BEAST<span className="text-[#A5FF75]">MODE</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#88A192]">
            Convert physical workouts into game XP, levels, and achievement badges.
            Push-ups, squats, and skipping are tracked via on-device MediaPipe AI pose
            detection, while walking, running, and cycling use your device sensors and GPS.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#A5FF75]/12 bg-[#090D0B] p-4">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#ECF7F0]">
                <Camera className="h-4 w-4 text-[#A5FF75]" />
                AI Pose Detection
              </div>
              <p className="mt-1.5 text-xs text-[#88A192]">
                Shoulder, elbow, hip, knee &amp; ankle angles computed locally in browser.
              </p>
            </div>
            <div className="rounded-2xl border border-[#A5FF75]/12 bg-[#090D0B] p-4">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#ECF7F0]">
                <MapPin className="h-4 w-4 text-[#A5FF75]" />
                GPS &amp; Motion Sensors
              </div>
              <p className="mt-1.5 text-xs text-[#88A192]">
                Real-time distance, pace, speed &amp; step estimation with strict validation.
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#A5FF75]/15 bg-[#090D0B] p-3.5 text-xs text-[#88A192]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A5FF75]" />
            <span>
              100% frontend-only. Camera frames and GPS coordinates are processed locally
              in memory and never uploaded.
            </span>
          </div>
        </motion.section>

        {/* Login Form */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-3xl border border-[#A5FF75]/20 bg-[#0E1511] p-6 sm:p-8 lg:col-span-5"
        >
          <h2 className="text-2xl font-bold text-[#ECF7F0]">Player Login</h2>
          <p className="mt-1 text-xs text-[#88A192]">
            Access your locally stored RPG profile.
          </p>

          {players.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#88A192]">
                  Saved Profiles on Device
                </p>
                {!confirmResetLogins ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetLogins(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-300 transition hover:text-rose-200"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Logins
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await onResetLogins?.();
                        setUsername('');
                        setPassword('');
                        setConfirmResetLogins(false);
                      }}
                      className="rounded-md bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetLogins(false)}
                      className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-[#ECF7F0]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {players.map((p) => {
                  const av =
                    PRESET_AVATARS.find((a) => a.id === p.avatarId) || PRESET_AVATARS[0];
                  return (
                    <div
                      key={p.playerId}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#A5FF75]/15 bg-[#090D0B] px-2.5 py-1.5 text-xs transition hover:border-[#A5FF75]/45"
                    >
                      <button
                        type="button"
                        onClick={() => setUsername(p.username)}
                        className="inline-flex items-center gap-2 text-left"
                      >
                        <img src={av.src} alt={av.name} className="h-7 w-7 rounded-lg" />
                        <div>
                          <p className="font-semibold text-[#ECF7F0]">{p.username}</p>
                          <p className="font-mono-num text-[10px] text-[#88A192]">
                            {p.playerId}
                          </p>
                        </div>
                      </button>
                      {onRemovePlayer && (
                        <button
                          type="button"
                          onClick={() => onRemovePlayer(p.playerId)}
                          className="ml-1 rounded p-0.5 text-[#88A192] transition hover:bg-rose-500/15 hover:text-rose-300"
                          title={`Remove ${p.username}`}
                          aria-label={`Remove saved login ${p.username}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="mb-1.5 block text-xs font-medium text-[#88A192]"
              >
                Username or Player ID
              </label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. StrikerAlex or RLF-4K9P2Q"
                className="w-full rounded-xl border border-[#A5FF75]/20 bg-[#090D0B] px-3.5 py-3 text-base text-[#ECF7F0] outline-none transition focus:border-[#A5FF75] sm:py-2.5 sm:text-sm"
                required
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-medium text-[#88A192]"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter profile password"
                className="w-full rounded-xl border border-[#A5FF75]/20 bg-[#090D0B] px-3.5 py-3 text-base text-[#ECF7F0] outline-none transition focus:border-[#A5FF75] sm:py-2.5 sm:text-sm"
                required
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A5FF75] px-4 py-3 text-sm font-bold text-[#090D0B] transition hover:brightness-105"
            >
              <LogIn className="h-4 w-4" />
              Login to Dashboard
            </button>
          </form>

          <button
            type="button"
            onClick={onGoSignup}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#A5FF75]/25 bg-[#131D17] px-4 py-2.5 text-xs font-semibold text-[#ECF7F0] transition hover:border-[#A5FF75]/55"
          >
            <UserPlus className="h-4 w-4 text-[#A5FF75]" />
            Create New Player Profile
          </button>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/5 p-3 text-[11px] text-[#88A192]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              Demo LocalStorage authentication only — not encrypted or server-verified,
              and not secure authentication.
            </span>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
