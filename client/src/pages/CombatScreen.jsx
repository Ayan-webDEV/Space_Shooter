// Combat Screen & Canvas Engine Mount (Enhanced AAA Sci-Fi HUD)
import React, { useRef, useEffect, useState } from 'react';
import { GameEngine } from '../game/GameEngine.js';
import { api } from '../services/api.js';
import { sound } from '../audio/audioManager.js';
import { ReviveModal } from '../components/ReviveModal.jsx';
import { MissionResultModal } from '../components/MissionResultModal.jsx';
import { SimulatedAdModal } from '../components/SimulatedAdModal.jsx';
import {
  Pause, Play, Shield, Zap, Crosshair, Radio,
  HeartPulse, Flame, Compass, AlertTriangle, Activity
} from 'lucide-react';

export const CombatScreen = ({
  mission,
  ship,
  profile,
  onExitCombat,
  onProfileUpdate
}) => {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [hudStats, setHudStats] = useState({
    health: 100, maxHealth: 100, shield: 50, maxShield: 50, score: 0, wave: 1, totalWaves: 3
  });
  const [activeBuffs, setActiveBuffs] = useState({});

  // Modal States
  const [showReviveModal, setShowReviveModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [activeAdOpportunity, setActiveAdOpportunity] = useState(null);
  const [completionTelemetry, setCompletionTelemetry] = useState(null);
  const [completionResult, setCompletionResult] = useState(null);

  const powerUpIcons = {
    shield_pulse: { icon: Shield, name: 'Shield Pulse', hotkey: '1' },
    rapid_fire: { icon: Zap, name: 'Rapid Fire', hotkey: '2' },
    spread_shot: { icon: Crosshair, name: '5-Way Spread', hotkey: '3' },
    homing_missiles: { icon: Crosshair, name: 'Homing Missiles', hotkey: '4' },
    emp_blast: { icon: Radio, name: 'EMP Blast', hotkey: '5' },
    repair_drone: { icon: HeartPulse, name: 'Nanite Repair', hotkey: '6' },
    overdrive: { icon: Flame, name: 'Overdrive', hotkey: '7' },
    emergency_warp: { icon: Compass, name: 'Tactical Warp', hotkey: '8' }
  };

  useEffect(() => {
    initSession();
    return () => {
      if (engineRef.current) engineRef.current.destroy();
    };
  }, []);

  const initSession = async () => {
    try {
      const res = await api.startGame(mission.id, ship.id);
      setSession(res.session);

      const missionDetail = await api.getMission(mission.id);

      const canvas = canvasRef.current;
      if (!canvas) return;

      const engine = new GameEngine(canvas, {
        shipData: ship,
        missionData: missionDetail.mission,
        bossData: missionDetail.boss,
        callbacks: {
          onPauseState: (paused) => setIsPaused(paused),
          onWaveUpdate: (w) => setHudStats(prev => ({ ...prev, wave: w.currentWave, totalWaves: w.totalWaves })),
          onDefeat: (telemetry) => handleDefeat(res.session.sessionId, telemetry),
          onVictory: (telemetry) => handleVictory(res.session.sessionId, telemetry)
        }
      });

      engineRef.current = engine;
      engine.start();
      sound.startMusic();
    } catch (err) {
      alert(`Combat launch aborted: ${err.message}`);
      onExitCombat();
    } finally {
      setSessionLoading(false);
    }
  };

  // Keyboard Hotkey Listener for Power-Ups
  useEffect(() => {
    const handleKeyDown = (e) => {
      const powerUpKeys = ['1', '2', '3', '4', '5', '6', '7', '8'];
      const index = powerUpKeys.indexOf(e.key);
      if (index !== -1) {
        const powerUpId = Object.keys(powerUpIcons)[index];
        if (powerUpId) handleUsePowerUp(powerUpId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profile, session]);

  // Telemetry HUD synchronization loop
  useEffect(() => {
    const timer = setInterval(() => {
      const eng = engineRef.current;
      if (eng && eng.player) {
        setHudStats(prev => ({
          ...prev,
          health: Math.max(0, Math.round(eng.player.health)),
          maxHealth: eng.player.maxHealth,
          shield: Math.max(0, Math.round(eng.player.shield)),
          maxShield: eng.player.maxShield,
          score: eng.score
        }));

        // Sync active buffs
        const buffs = {};
        for (const [k, v] of Object.entries(eng.activePowerUps || {})) {
          if (v > 0) buffs[k] = v.toFixed(1);
        }
        setActiveBuffs(buffs);
      }
    }, 80);
    return () => clearInterval(timer);
  }, []);

  const handleDefeat = async (sessionId, telemetry) => {
    setCompletionTelemetry(telemetry);
    try {
      const res = await api.completeGame(sessionId, telemetry);
      setCompletionResult(res);
      setShowReviveModal(true);
    } catch (err) {
      console.error(err);
      setShowReviveModal(true);
    }
  };

  const handleVictory = async (sessionId, telemetry) => {
    setCompletionTelemetry(telemetry);
    try {
      const res = await api.completeGame(sessionId, telemetry);
      setCompletionResult(res);
      setShowResultModal(true);
    } catch (err) {
      console.error(err);
      setShowResultModal(true);
    }
  };

  const handleWatchAdRevive = async () => {
    try {
      const oppRes = await api.createAdOpportunity('REVIVE', session.sessionId, mission.id);
      setActiveAdOpportunity(oppRes.opportunity);
    } catch (err) {
      alert(err.message);
    }
  };

  const onAdRewardVerified = (grantResult) => {
    setActiveAdOpportunity(null);
    if (showReviveModal) {
      setShowReviveModal(false);
      if (engineRef.current) {
        engineRef.current.revivePlayer();
        engineRef.current.start();
      }
    }
  };

  const handleWatchAdDoubleScore = async (onSuccess) => {
    try {
      const oppRes = await api.createAdOpportunity('DOUBLE_SCORE', session.sessionId, mission.id);
      setActiveAdOpportunity({
        ...oppRes.opportunity,
        customCallback: onSuccess
      });
    } catch (err) {
      alert(err.message);
    }
  };

  const handleWatchAdDoubleCredits = async (onSuccess) => {
    try {
      const oppRes = await api.createAdOpportunity('DOUBLE_CREDITS', session.sessionId, mission.id);
      setActiveAdOpportunity({
        ...oppRes.opportunity,
        customCallback: onSuccess
      });
    } catch (err) {
      alert(err.message);
    }
  };

  const handleClaimFinalRewards = async () => {
    if (!session) return;
    try {
      await api.claimRewards(session.sessionId);
      if (onProfileUpdate) onProfileUpdate();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUsePowerUp = async (powerUpId) => {
    if (!engineRef.current) return;
    const inventoryCount = profile?.powerUpInventory?.[powerUpId] || 0;
    if (inventoryCount <= 0) return;

    sound.playClick();
    try {
      await api.usePowerUp(session.sessionId, powerUpId);
      engineRef.current.activatePowerUp(powerUpId);
      if (onProfileUpdate) onProfileUpdate();
    } catch (err) {
      console.error(err);
    }
  };

  const healthPct = Math.max(0, (hudStats.health / hudStats.maxHealth) * 100);
  const shieldPct = Math.max(0, (hudStats.shield / hudStats.maxShield) * 100);
  const isCriticalHull = healthPct < 30;

  return (
    <div className="relative w-full h-[calc(100dvh-65px)] bg-slate-950 flex flex-col items-center justify-between overflow-hidden select-none">
      {/* Top Cyberpunk Tactical HUD */}
      <div className="w-full max-w-4xl px-3 sm:px-6 py-2 z-20 flex items-center justify-between bg-gradient-to-b from-slate-950 via-slate-950/90 to-transparent border-b border-cyan-500/10">
        {/* Left: Vitals (Hull & Deflector Shield) */}
        <div className="space-y-1.5 w-44 sm:w-60">
          {/* Hull Integrity Bar */}
          <div className="space-y-0.5">
            <div className="flex justify-between items-center text-[10px] font-mono font-bold tracking-wider">
              <span className={`flex items-center gap-1 ${isCriticalHull ? 'text-red-400 animate-pulse font-black' : 'text-slate-300'}`}>
                {isCriticalHull && <AlertTriangle className="w-3 h-3 text-red-500" />}
                HULL
              </span>
              <span className={isCriticalHull ? 'text-red-400 font-extrabold' : 'text-slate-300'}>
                {hudStats.health} <span className="text-slate-500">/ {hudStats.maxHealth}</span>
              </span>
            </div>
            <div className="w-full bg-slate-900/90 border border-red-950/80 rounded-sm h-2.5 overflow-hidden p-0.5 shadow-inner">
              <div
                className={`h-full transition-all duration-200 rounded-sm ${
                  isCriticalHull
                    ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-pulse'
                    : 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-500'
                }`}
                style={{ width: `${healthPct}%` }}
              />
            </div>
          </div>

          {/* Deflector Shield Bar */}
          <div className="space-y-0.5">
            <div className="flex justify-between items-center text-[10px] font-mono font-bold tracking-wider">
              <span className="text-cyan-400 flex items-center gap-1">
                <Shield className="w-3 h-3" /> SHIELD
              </span>
              <span className="text-cyan-300 font-mono">
                {hudStats.shield} <span className="text-slate-500">/ {hudStats.maxShield}</span>
              </span>
            </div>
            <div className="w-full bg-slate-900/90 border border-cyan-950/80 rounded-sm h-2 overflow-hidden p-0.5 shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 transition-all duration-200 rounded-sm shadow-[0_0_8px_rgba(0,240,255,0.6)]"
                style={{ width: `${shieldPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Center: Mission Sector & Wave Progress */}
        <div className="text-center px-2">
          <div className="text-[10px] text-cyan-400 font-mono tracking-widest uppercase truncate max-w-[140px] sm:max-w-none">
            {mission.title}
          </div>
          <div className="flex items-center justify-center gap-1.5 mt-0.5">
            <span className="font-orbitron font-extrabold text-xs sm:text-sm text-white tracking-wider">
              WAVE {hudStats.wave}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">/ {hudStats.totalWaves}</span>
          </div>
        </div>

        {/* Right: Tactical Score & Pause */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="text-right">
            <div className="text-[9px] text-slate-400 font-mono tracking-wider uppercase">COMBAT SCORE</div>
            <div className="font-orbitron font-black text-sm sm:text-lg text-amber-400 tracking-wide drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]">
              {hudStats.score.toLocaleString()}
            </div>
          </div>

          <button
            onClick={() => engineRef.current?.togglePause()}
            className="p-2 sm:p-2.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 text-cyan-400 hover:text-white hover:border-cyan-400 shadow-neon-cyan transition active:scale-95"
            title="Pause Sortie (P)"
          >
            {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas Display */}
      <div className="relative flex-1 w-full max-w-4xl flex items-center justify-center p-1 sm:p-2 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={500}
          height={720}
          className="w-full max-w-[500px] h-full max-h-[720px] rounded-2xl border-2 border-cyan-500/40 shadow-2xl shadow-cyan-950/80 bg-slate-950 cursor-crosshair touch-none"
        />

        {/* Active Buffs Floating Overlay on Canvas Side */}
        {Object.keys(activeBuffs).length > 0 && (
          <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 pointer-events-none">
            {activeBuffs.shield && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-cyan-950/80 border border-cyan-400 text-cyan-300 font-mono text-[10px] shadow-neon-cyan animate-pulse">
                <Shield className="w-3 h-3" />
                <span>SHIELD OVERCHARGE {activeBuffs.shield}s</span>
              </div>
            )}
            {activeBuffs.rapidFire && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-950/80 border border-amber-400 text-amber-300 font-mono text-[10px] shadow-neon-gold animate-pulse">
                <Zap className="w-3 h-3" />
                <span>RAPID FIRE {activeBuffs.rapidFire}s</span>
              </div>
            )}
            {activeBuffs.spreadShot && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-950/80 border border-blue-400 text-blue-300 font-mono text-[10px] animate-pulse">
                <Crosshair className="w-3 h-3" />
                <span>5-WAY SPREAD {activeBuffs.spreadShot}s</span>
              </div>
            )}
            {activeBuffs.overdrive && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-950/80 border border-rose-400 text-rose-300 font-mono text-[10px] animate-pulse">
                <Flame className="w-3 h-3" />
                <span>OVERDRIVE {activeBuffs.overdrive}s</span>
              </div>
            )}
          </div>
        )}

        {/* Pause Overlay */}
        {isPaused && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 backdrop-blur-md">
            <div className="w-80 bg-slate-900 border-2 border-cyan-500/50 rounded-2xl p-6 text-center space-y-4 shadow-2xl shadow-cyan-950">
              <h3 className="font-orbitron font-black text-2xl text-white tracking-wider">TACTICAL PAUSE</h3>
              <p className="text-xs text-slate-400 font-rajdhani">Ship telemetry suspended in combat sector</p>

              <button
                onClick={() => engineRef.current?.togglePause()}
                className="w-full py-3 rounded-xl font-orbitron text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-neon-cyan transition"
              >
                RESUME SORTIE
              </button>

              <button
                onClick={onExitCombat}
                className="w-full py-2.5 rounded-xl font-orbitron text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
              >
                ABANDON MISSION
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tactical Power-Up Tray */}
      <div className="w-full max-w-4xl px-2 sm:px-4 py-2 z-20 flex items-center justify-center gap-1.5 sm:gap-2.5 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent border-t border-cyan-500/10 overflow-x-auto scrollbar-none">
        {Object.entries(powerUpIcons).map(([id, info]) => {
          const Icon = info.icon;
          const count = profile?.powerUpInventory?.[id] || 0;
          return (
            <button
              key={id}
              disabled={count <= 0}
              onClick={() => handleUsePowerUp(id)}
              title={`${info.name} (Press ${info.hotkey})`}
              className={`relative p-2 sm:p-2.5 rounded-xl border flex flex-col items-center transition-all ${
                count > 0
                  ? 'bg-slate-900/90 border-cyan-500/40 text-cyan-300 hover:border-cyan-300 hover:shadow-neon-cyan active:scale-95'
                  : 'bg-slate-950/40 border-slate-900 text-slate-700 cursor-not-allowed opacity-40'
              }`}
            >
              {/* Hotkey Indicator Badge */}
              <span className="hidden sm:block absolute -top-1.5 -right-1.5 px-1 py-0.2 bg-slate-800 border border-slate-700 text-[8px] font-mono text-slate-400 rounded">
                {info.hotkey}
              </span>

              <Icon className="w-4 h-4 sm:w-5 sm:h-5 drop-shadow-[0_0_8px_rgba(0,240,255,0.4)]" />
              <span className="text-[9px] font-mono mt-0.5 font-bold">
                x{count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Revive Modal */}
      {showReviveModal && (
        <ReviveModal
          revivesUsed={session?.revivesUsed || 0}
          maxRevives={1}
          onWatchAdRevive={handleWatchAdRevive}
          onRestart={() => { setShowReviveModal(false); initSession(); }}
          onExitHangar={onExitCombat}
        />
      )}

      {/* Victory / Result Modal */}
      {showResultModal && (
        <MissionResultModal
          session={session}
          telemetry={completionTelemetry}
          stars={completionResult?.stars || 1}
          eligibleCredits={completionResult?.eligibleCredits || 100}
          eligibleXP={completionResult?.eligibleXP || 50}
          eligibleCores={completionResult?.eligibleCores || 0}
          onClaim={handleClaimFinalRewards}
          onWatchAdDoubleScore={handleWatchAdDoubleScore}
          onWatchAdDoubleCredits={handleWatchAdDoubleCredits}
          onContinue={onExitCombat}
        />
      )}

      {/* Simulated Ad Modal */}
      {activeAdOpportunity && (
        <SimulatedAdModal
          opportunity={activeAdOpportunity}
          onClose={() => setActiveAdOpportunity(null)}
          onRewardGranted={(result) => {
            if (activeAdOpportunity.customCallback) {
              activeAdOpportunity.customCallback(result);
            }
            onAdRewardVerified(result);
          }}
        />
      )}
    </div>
  );
};
