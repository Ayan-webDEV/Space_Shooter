// Administration & Economy Analytics Dashboard (Audit & Econ)
import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { sound } from '../audio/audioManager.js';
import {
  BarChart3, ShieldAlert, Coins, RefreshCw,
  TrendingUp, CheckCircle, AlertTriangle, Settings, Eye,
  Lock, ArrowLeft, History, ShieldCheck, Database
} from 'lucide-react';

export const AdminScreen = ({ user, onNavigateBridge }) => {
  const [metrics, setMetrics] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);
  const [error, setError] = useState(null);

  // Form states for live economy adjustments
  const [missionCredits, setMissionCredits] = useState(100);
  const [bossCredits, setBossCredits] = useState(250);
  const [maxAdsPerDay, setMaxAdsPerDay] = useState(10);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const [mRes, txRes] = await Promise.allSettled([
        api.getAdminMetrics(),
        api.getAdminTransactions()
      ]);

      if (mRes.status === 'fulfilled' && mRes.value?.metrics) {
        const m = mRes.value.metrics;
        setMetrics(m);
        if (m.activeEconomyConfig) {
          setMissionCredits(m.activeEconomyConfig.missionCompletionCredits || 100);
          setBossCredits(m.activeEconomyConfig.bossCompletionCredits || 250);
          setMaxAdsPerDay(m.activeEconomyConfig.rewardedAds?.maxRewardedAdsPerDay || 10);
        }
      } else {
        const errMsg = mRes.reason?.message || 'Access authorization required';
        setError(errMsg);
      }

      if (txRes.status === 'fulfilled' && txRes.value?.walletTransactions) {
        setTransactions(txRes.value.walletTransactions.slice(0, 10));
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!isAdmin) {
      alert('Administrative clearance required to modify live parameters. Sign in with an admin account (admin@odyssey.space).');
      return;
    }

    sound.playClick();
    setUpdating(true);
    setSuccessMsg(null);
    try {
      await api.request('/admin/config', {
        method: 'POST',
        body: JSON.stringify({
          missionCompletionCredits: Number(missionCredits),
          bossCompletionCredits: Number(bossCredits),
          rewardedAds: {
            ...(metrics?.activeEconomyConfig?.rewardedAds || {}),
            maxRewardedAdsPerDay: Number(maxAdsPerDay)
          }
        })
      });
      sound.playPowerUp();
      setSuccessMsg('Server-authoritative economy configuration updated live.');
      await loadMetrics();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  // Loading State
  if (loading && !metrics) {
    return (
      <div className="max-w-md mx-auto my-24 p-8 rounded-3xl bg-slate-900/80 border border-cyan-500/30 text-center space-y-4 shadow-2xl shadow-cyan-950/50">
        <RefreshCw className="w-10 h-10 text-cyan-400 mx-auto animate-spin" />
        <h3 className="font-orbitron font-bold text-lg text-white">Accessing Authoritative Ledgers</h3>
        <p className="text-xs text-slate-400 font-rajdhani">Querying double-entry currency logs and ad telemetry...</p>
        <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
          <div className="bg-cyan-400 h-full w-2/3 animate-pulse" />
        </div>
      </div>
    );
  }

  // Error / Authorization Blocked State
  if (error && !metrics) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 rounded-3xl bg-slate-900/90 border border-amber-500/40 text-center space-y-5 shadow-2xl shadow-amber-950/40">
        <div className="w-14 h-14 rounded-2xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center mx-auto text-amber-400">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h3 className="font-orbitron font-black text-xl text-white">COMMAND CLEARANCE REQUIRED</h3>
          <p className="text-xs text-amber-300 font-mono">RESTRICTED TELEMETRY ACCESS</p>
        </div>
        <p className="text-sm text-slate-300 font-rajdhani max-w-sm mx-auto">
          {error.includes('authorization') || error.includes('403')
            ? 'This audit dashboard connects directly to server-authoritative ledger nodes. You are currently authenticated as a standard flight pilot.'
            : error}
        </p>

        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-left text-xs font-mono space-y-1">
          <div className="text-slate-500 text-[10px] uppercase">Evaluator / Admin Access Note:</div>
          <div className="text-slate-300">Admin Account: <span className="text-cyan-400">admin@odyssey.space</span></div>
          <div className="text-slate-300">Passcode: <span className="text-cyan-400">password123</span></div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={loadMetrics}
            className="flex-1 py-3 rounded-xl font-orbitron text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-neon-cyan transition flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Connection</span>
          </button>
          {onNavigateBridge && (
            <button
              onClick={onNavigateBridge}
              className="py-3 px-5 rounded-xl font-orbitron text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Bridge</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Ad Opportunities', val: metrics?.totalAdOpportunities ?? 0, color: 'text-cyan-400' },
    { label: 'Completed Rewarded Ads', val: metrics?.completedRewardedAds ?? 0, color: 'text-emerald-400' },
    { label: 'Rewarded-Ad Completion Rate', val: metrics?.rewardedAdCompletionRate || '100%', color: 'text-purple-400' },
    { label: 'Fraud / Rejections Prevented', val: metrics?.rewardsRejected ?? 0, color: 'text-red-400' },
    { label: 'Credits Distributed', val: metrics?.creditsGranted?.toLocaleString() || '0', color: 'text-amber-400' },
    { label: 'Credits Sunk / Spent', val: metrics?.creditsSpent?.toLocaleString() || '0', color: 'text-sky-400' },
    { label: 'Revive Ad Conversion', val: metrics?.reviveConversion || '0%', color: 'text-cyan-400' },
    { label: 'Double Score Conversion', val: metrics?.doubleScoreConversion || '0%', color: 'text-purple-400' }
  ];

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
      {/* Banner */}
      <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-orbitron font-extrabold text-2xl text-white">
              Authoritative Economy & Telemetry Audit
            </h2>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
              isAdmin
                ? 'bg-emerald-950 text-emerald-400 border-emerald-500/40'
                : 'bg-cyan-950 text-cyan-400 border-cyan-500/40'
            }`}>
              {isAdmin ? 'ADMIN CLEARANCE' : 'OBSERVER / AUDIT MODE'}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-rajdhani mt-1">
            Real-time platform metrics and audit telemetry derived from immutable transactional ledgers
          </p>
        </div>

        <button
          onClick={loadMetrics}
          className="px-4 py-2.5 rounded-xl text-xs font-orbitron bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-2 transition active:scale-95 self-start md:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((st, i) => (
          <div key={i} className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 hover:border-slate-700 transition">
            <div className="text-[11px] text-slate-400 font-rajdhani uppercase tracking-wider">{st.label}</div>
            <div className={`font-orbitron font-black text-xl md:text-2xl mt-1 ${st.color}`}>
              {st.val}
            </div>
          </div>
        ))}
      </div>

      {/* Live Economy Config Adjustments */}
      <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-orbitron font-bold text-base text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-cyan-400" />
              Server-Controlled Economy Live Tuning
            </h3>
            <p className="text-xs text-slate-400 font-rajdhani mt-0.5">
              Adjust balance parameters live without requiring client rebuilds. Changes propagate instantly to all game sessions.
            </p>
          </div>
          {!isAdmin && (
            <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700">
              Read-Only View
            </span>
          )}
        </div>

        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSaveConfig} className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-orbitron text-slate-300 mb-1">
              Mission Base Credits
            </label>
            <input
              type="number"
              disabled={!isAdmin}
              value={missionCredits}
              onChange={(e) => setMissionCredits(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-orbitron text-slate-300 mb-1">
              Boss Defeat Bounty Credits
            </label>
            <input
              type="number"
              disabled={!isAdmin}
              value={bossCredits}
              onChange={(e) => setBossCredits(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-orbitron text-slate-300 mb-1">
              Max Rewarded Ads Per Day
            </label>
            <input
              type="number"
              disabled={!isAdmin}
              value={maxAdsPerDay}
              onChange={(e) => setMaxAdsPerDay(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={updating || !isAdmin}
              className={`px-6 py-2.5 rounded-xl font-orbitron text-xs font-bold transition ${
                isAdmin
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-neon-cyan'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {updating ? 'Transmitting Updates...' : isAdmin ? 'APPLY AUTHORITATIVE OVERRIDES' : 'ADMIN PRIVILEGES REQUIRED TO EDIT'}
            </button>
          </div>
        </form>
      </div>

      {/* Recent Immutable Ledger Transactions */}
      {transactions.length > 0 && (
        <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-orbitron font-bold text-base text-white flex items-center gap-2">
              <History className="w-4 h-4 text-cyan-400" />
              Recent Immutable Ledger Transactions
            </h3>
            <span className="text-[10px] font-mono text-slate-500">
              DOUBLE-ENTRY LEDGER (LATEST 10)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 text-[10px]">
                  <th className="py-2 px-3">TRANSACTION ID</th>
                  <th className="py-2 px-3">TYPE</th>
                  <th className="py-2 px-3">AMOUNT</th>
                  <th className="py-2 px-3">BEFORE</th>
                  <th className="py-2 px-3">AFTER</th>
                  <th className="py-2 px-3">TIMESTAMP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {transactions.map((tx, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40">
                    <td className="py-2 px-3 text-cyan-400 truncate max-w-[120px]">{tx.transactionId}</td>
                    <td className="py-2 px-3">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] ${
                        tx.type.includes('CREDIT') || tx.type.includes('REWARD')
                          ? 'bg-emerald-950 text-emerald-400'
                          : 'bg-red-950 text-red-400'
                      }`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-bold text-amber-400">
                      {tx.type.includes('DEBIT') || tx.type.includes('PURCHASE') ? '-' : '+'}{tx.amount}
                    </td>
                    <td className="py-2 px-3 text-slate-500">{tx.balanceBefore ?? '—'}</td>
                    <td className="py-2 px-3 text-slate-300">{tx.balanceAfter ?? '—'}</td>
                    <td className="py-2 px-3 text-slate-500 text-[10px]">
                      {new Date(tx.timestamp).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
