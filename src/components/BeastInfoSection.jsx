import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Activity, Award, Bike, Camera, Dumbbell, Footprints, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { LEVELS } from '../utils/levelSystem.js';
import { EXERCISE_META, EXERCISE_TYPES, PRESET_AVATARS } from '../utils/xpSystem.js';

gsap.registerPlugin(ScrollTrigger);

const MODE_CARDS = [
  { key: EXERCISE_TYPES.PUSHUPS, icon: Dumbbell, badge: 'Pose AI' },
  { key: EXERCISE_TYPES.SQUATS, icon: Activity, badge: 'Pose AI' },
  { key: EXERCISE_TYPES.SKIPPING, icon: Zap, badge: 'Pose AI' },
  { key: EXERCISE_TYPES.RUNNING, icon: Footprints, badge: 'GPS' },
  { key: EXERCISE_TYPES.CYCLING, icon: Bike, badge: 'GPS' },
  { key: EXERCISE_TYPES.WALKING, icon: Sparkles, badge: 'Motion' },
  { key: EXERCISE_TYPES.AUTO_MOTION, icon: Camera, badge: 'Hybrid' },
];

export function BeastInfoSection({ onStartLogin, onStartSignup }) {
  const sectionRef = useRef(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.beast-info-card',
        { opacity: 0, y: 26 },
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 78%',
            once: true,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="features-info"
      ref={sectionRef}
      className="py-14 sm:py-20"
      style={{
        background:
          'radial-gradient(circle at 20% 15%, rgba(165,255,117,0.08) 0%, transparent 45%), #090D0B',
        borderTop: '1px solid rgba(165,255,117,0.14)',
        borderBottom: '1px solid rgba(165,255,117,0.14)',
      }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p
              style={{
                color: '#a5ff75',
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.32em',
                textTransform: 'uppercase',
                marginBottom: '10px',
              }}
            >
              Kinetic Verification System
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#ECF7F0] sm:text-4xl">
              7 Verified Modes. <span className="text-[#a5ff75]">Real-World XP.</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#88A192]">
            Every workout mode validates physical effort through on-device MediaPipe landmarks, accelerometer peak detection, or high-accuracy GPS before awarding XP.
          </p>
        </div>

        {/* 7 Exercise Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODE_CARDS.map((item) => {
            const meta = EXERCISE_META[item.key];
            const Icon = item.icon;
            if (!meta) return null;
            return (
              <article
                key={meta.id}
                className="beast-info-card rounded-2xl border border-[#A5FF75]/16 bg-[#0E1511] p-5 transition hover:border-[#A5FF75]/45"
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#A5FF75]/25 bg-[#131D17] text-[#A5FF75]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-[#A5FF75]/25 bg-[#131D17] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A5FF75]">
                    {item.badge}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold text-[#ECF7F0]">{meta.name}</h3>
                <p className="mt-1 text-xs font-medium text-[#5fe08c]">{meta.trackingMethod}</p>
                <p className="mt-2.5 text-xs leading-relaxed text-[#88A192]">{meta.description}</p>

                <div className="mt-4 border-t border-[#A5FF75]/12 pt-3 font-mono-num text-xs font-bold text-[#ECF7F0]">
                  {meta.xpRuleLabel}
                </div>
              </article>
            );
          })}

          {/* Anti-Cheat & Privacy Card */}
          <article className="beast-info-card flex flex-col justify-between rounded-2xl border border-[#A5FF75]/30 bg-gradient-to-br from-[#132218] to-[#0E1511] p-5">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#A5FF75] text-[#090D0B]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#ECF7F0]">100% On-Device Vault</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#88A192]">
                Duplicate session protection prevents double-counting, while all camera frames, GPS tracks, and stats stay purely in local browser storage.
              </p>
            </div>
            <div className="mt-4 flex gap-2 pt-3">
              <button
                type="button"
                onClick={onStartLogin}
                className="flex-1 rounded-xl bg-[#A5FF75] px-3 py-2 text-xs font-bold text-[#090D0B] transition hover:brightness-105"
              >
                Login
              </button>
              <button
                type="button"
                onClick={onStartSignup}
                className="flex-1 rounded-xl border border-[#A5FF75]/35 bg-[#090D0B] px-3 py-2 text-xs font-semibold text-[#ECF7F0] transition hover:border-[#A5FF75]"
              >
                Sign Up
              </button>
            </div>
          </article>
        </div>

        {/* RPG Rank Progression + Class Avatars */}
        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          {/* 5 Rank Tiers */}
          <div className="beast-info-card rounded-3xl border border-[#A5FF75]/18 bg-[#0E1511] p-6 lg:col-span-7">
            <div className="mb-4 flex items-center gap-2">
              <Award className="h-4 w-4 text-[#A5FF75]" />
              <h3 className="font-display text-lg font-bold text-[#ECF7F0]">RPG Level &amp; Rank Ladder</h3>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {LEVELS.map((lvl) => (
                <div
                  key={lvl.level}
                  className="rounded-2xl border border-[#A5FF75]/15 bg-[#090D0B] p-3.5"
                >
                  <div className="font-mono-num text-[11px] font-bold text-[#A5FF75]">{lvl.badge}</div>
                  <div className="mt-1 font-display text-sm font-bold text-[#ECF7F0]">{lvl.title}</div>
                  <div className="mt-1 font-mono-num text-[11px] text-[#88A192]">
                    {lvl.minXp.toLocaleString()} XP
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6 Player Classes */}
          <div className="beast-info-card rounded-3xl border border-[#A5FF75]/18 bg-[#0E1511] p-6 lg:col-span-5">
            <h3 className="font-display text-lg font-bold text-[#ECF7F0]">Select Your Player Class</h3>
            <p className="mt-1 text-xs text-[#88A192]">
              Pick an athletic archetype when creating your local RPG profile.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {PRESET_AVATARS.map((av) => (
                <div
                  key={av.id}
                  className="flex items-center gap-2 rounded-xl border border-[#A5FF75]/14 bg-[#090D0B] p-2"
                >
                  <img src={av.src} alt={av.name} className="h-8 w-8 rounded-lg bg-[#131D17]" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#ECF7F0]">{av.name}</div>
                    <div className="truncate text-[10px] text-[#88A192]">{av.role.replace(' Class', '')}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
