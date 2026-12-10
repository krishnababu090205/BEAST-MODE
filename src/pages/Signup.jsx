import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Lock, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { PRESET_AVATARS } from '../utils/xpSystem.js';

export function Signup({ onSignup, onGoLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [avatarId, setAvatarId] = useState(PRESET_AVATARS[0].id);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = onSignup({ username, password, avatarId });
    if (!res.ok) setError(res.error);
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#090D0B] px-4 py-8 text-[#ECF7F0]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl border border-[#A5FF75]/20 bg-[#0E1511] p-6 sm:p-8"
      >
        <button
          type="button"
          onClick={onGoLogin}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#88A192] transition hover:text-[#A5FF75]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </button>

        <h1 className="mt-4 text-2xl font-bold text-[#ECF7F0]">Create Player Profile</h1>
        <p className="mt-1 text-xs text-[#88A192]">
          A unique Player ID (RLF-XXXXXX) will be generated locally in your browser.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-[#88A192]">Select Player Avatar</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {PRESET_AVATARS.map((av) => {
                const selected = avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition ${
                      selected
                        ? 'border-[#A5FF75] bg-[#A5FF75]/10'
                        : 'border-[#A5FF75]/15 bg-[#090D0B] hover:border-[#A5FF75]/35'
                    }`}
                  >
                    <img src={av.src} alt={av.name} className="h-10 w-10 rounded-lg" />
                    <span className="text-[11px] font-semibold text-[#ECF7F0]">
                      {av.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="signup-username"
              className="mb-1.5 block text-xs font-medium text-[#88A192]"
            >
              Username
            </label>
            <input
              id="signup-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Choose a player name"
              minLength={3}
              className="w-full rounded-xl border border-[#A5FF75]/20 bg-[#090D0B] px-3.5 py-3 text-base text-[#ECF7F0] outline-none transition focus:border-[#A5FF75] sm:py-2.5 sm:text-sm"
              required
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="mb-1.5 block text-xs font-medium text-[#88A192]"
            >
              Demo Password
            </label>
            <input
              id="signup-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 4 characters"
              minLength={4}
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
            <UserPlus className="h-4 w-4" />
            Start RPG Journey
          </button>
        </form>

        <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/5 p-3 text-[11px] text-[#88A192]">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>
            Frontend-only LocalStorage demo auth — not secure authentication. All data
            stays on this device.
          </span>
        </div>
      </motion.div>
    </div>
  );
}
