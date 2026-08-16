import React, { useState, useEffect } from 'react';
import { QueueSystemParams, QueueMetrics, SimulationStats, Customer, ServerState } from '../types';
import { 
  Users, 
  Server as ServerIcon, 
  Sparkles, 
  ArrowRight, 
  CheckCircle, 
  Clock, 
  Activity, 
  ShieldAlert,
  Volume2,
  Maximize2,
  Eye,
  Coffee,
  CheckCircle2,
  Smile,
  LogOut,
  LogIn
} from 'lucide-react';

interface QueuingSceneAnimationProps {
  params: QueueSystemParams;
  metrics: QueueMetrics;
  stats: SimulationStats;
  waitingQueue: Customer[];
  servers: ServerState[];
  isPlaying: boolean;
  speedMultiplier: number;
}

// Color palette for stylized avatars
const AVATAR_COLORS = [
  { body: '#6366f1', hair: '#1e293b', shirt: '#4f46e5', skin: '#fcd34d' },
  { body: '#06b6d4', hair: '#334155', shirt: '#0891b2', skin: '#fde68a' },
  { body: '#10b981', hair: '#0f172a', shirt: '#059669', skin: '#fed7aa' },
  { body: '#f59e0b', hair: '#475569', shirt: '#d97706', skin: '#fef08a' },
  { body: '#ec4899', hair: '#1e1b4b', shirt: '#db2777', skin: '#fbcfe8' },
  { body: '#8b5cf6', hair: '#312e81', shirt: '#7c3aed', skin: '#fde047' },
  { body: '#14b8a6', hair: '#134e4a', shirt: '#0d9488', skin: '#fef08a' },
  { body: '#f97316', hair: '#431407', shirt: '#ea580c', skin: '#fed7aa' },
];

export const QueuingSceneAnimation: React.FC<QueuingSceneAnimationProps> = ({
  params,
  metrics,
  stats,
  waitingQueue,
  servers,
  isPlaying,
  speedMultiplier,
}) => {
  const [showBadges, setShowBadges] = useState(true);
  const [showTimers, setShowTimers] = useState(true);
  const [activeTab, setActiveTab] = useState<'standard' | 'night'>('standard');

  // Animation frame state for walking bob effect
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let animId: number;
    const update = () => {
      setTick((t) => (t + 1) % 360);
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, []);

  const getAvatarTheme = (id: number) => {
    return AVATAR_COLORS[id % AVATAR_COLORS.length];
  };

  // Compute busy servers count
  const busyCount = servers.filter((s) => s.currentCustomer !== null).length;
  const isNight = activeTab === 'night';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all">
      
      {/* Top Banner Header */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-sm ring-2 ring-indigo-400/20">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold tracking-tight text-white">
                全景拟真排队场景动画推演 (Panoramic Queuing Dynamics Stage)
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-400 animate-ping' : 'bg-slate-400'}`} />
                {isPlaying ? '实时仿真运转中' : '沙盘就绪 / 暂停'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">
              从左至右呈现：顾客到达入口 ➔ 一米线排队等待区 ➔ 多服务台窗口办理 ➔ 离场通道
            </p>
          </div>
        </div>

        {/* Action Controls & Display Toggles */}
        <div className="flex items-center space-x-2 text-xs">
          <button
            onClick={() => setShowBadges(!showBadges)}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1 ${
              showBadges 
                ? 'bg-indigo-600 border-indigo-500 text-white' 
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>顾客标签</span>
          </button>

          <button
            onClick={() => setShowTimers(!showTimers)}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1 ${
              showTimers 
                ? 'bg-indigo-600 border-indigo-500 text-white' 
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>等待计时</span>
          </button>

          <button
            onClick={() => setActiveTab(isNight ? 'standard' : 'night')}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1 ${
              isNight
                ? 'bg-indigo-900 border-indigo-700 text-cyan-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isNight ? '夜间高对比' : '标准大厅'}</span>
          </button>
        </div>
      </div>

      {/* Main Queuing Stage (Visual Left-to-Right Panoramic Pipeline) */}
      <div className={`p-6 relative overflow-x-auto min-w-[900px] transition-colors duration-300 ${
        isNight 
          ? 'bg-slate-950 text-white' 
          : 'bg-gradient-to-b from-slate-50 to-slate-100/90 text-slate-800'
      }`}>
        
        {/* Subtle Floor Grid Texture */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            backgroundImage: `radial-gradient(${isNight ? '#334155' : '#cbd5e1'} 1px, transparent 1px)`,
            backgroundSize: '24px 24px'
          }}
        />

        {/* 4-Stage Main Container */}
        <div className="relative z-10 grid grid-cols-12 gap-5 items-stretch min-h-[360px]">
          
          {/* ================= STAGE 1: ARRIVAL GATE (左侧：顾客到达入口) ================= */}
          <div className="col-span-3 flex flex-col justify-between p-4 rounded-2xl border bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
            
            {/* Stage Header */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[10px]">
                    1
                  </span>
                  <span>到达入口 (Arrival Gate)</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  λ = {params.lambda}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                顾客按泊松流到达，平均间隔 {(1 / params.lambda).toFixed(2)}s
              </p>
            </div>

            {/* Visual Entrance Arch & Walking Characters */}
            <div className="my-auto py-4 flex flex-col items-center justify-center space-y-4">
              
              {/* Modern Glass Entrance Gate Door */}
              <div className="relative w-40 h-28 rounded-2xl border-2 border-dashed border-emerald-400 dark:border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 flex flex-col items-center justify-center p-3 shadow-inner">
                <div className="absolute -top-3 px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[9px] font-bold flex items-center gap-1 shadow-sm">
                  <LogIn className="w-2.5 h-2.5" />
                  <span>ENTRANCE 入口</span>
                </div>

                {/* Animated Newly Arrived Walking Customer (小人) */}
                <div className="flex items-center space-x-3">
                  <div 
                    className={`flex flex-col items-center transition-transform duration-300 ${
                      isPlaying ? 'animate-bounce' : ''
                    }`}
                    style={{
                      transform: isPlaying ? `translateY(${Math.sin(tick * 0.1) * 3}px)` : 'none'
                    }}
                  >
                    {/* SVG Little Character (小人) */}
                    <svg width="36" height="52" viewBox="0 0 36 52" className="drop-shadow-sm">
                      {/* Head */}
                      <circle cx="18" cy="10" r="7" fill="#fed7aa" />
                      {/* Hair */}
                      <path d="M12 8 Q18 3 24 8 Q23 4 18 4 Q13 4 12 8 Z" fill="#1e293b" />
                      {/* Torso / Shirt */}
                      <rect x="11" y="17" width="14" height="18" rx="4" fill="#059669" />
                      {/* Arms */}
                      <rect x="7" y="18" width="4" height="12" rx="2" fill="#047857" />
                      <rect x="25" y="18" width="4" height="12" rx="2" fill="#047857" />
                      {/* Legs */}
                      <rect x="12" y="35" width="4" height="14" rx="2" fill="#1e293b" />
                      <rect x="20" y="35" width="4" height="14" rx="2" fill="#1e293b" />
                      {/* Briefcase/Phone */}
                      <rect x="26" y="27" width="5" height="4" rx="1" fill="#f59e0b" />
                    </svg>

                    {showBadges && (
                      <span className="mt-1 px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-[9px] font-mono font-bold">
                        新到达
                      </span>
                    )}
                  </div>

                  {/* Flow Arrow to Queue */}
                  <div className="flex flex-col items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <ArrowRight className="w-5 h-5 animate-pulse" />
                    <span className="text-[9px] font-mono">进队</span>
                  </div>
                </div>

              </div>

            </div>

            {/* Entrance Footer Status */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[10px] text-slate-500 font-mono">
              <span>累计到达: <strong className="text-slate-900 dark:text-white">{stats.totalArrived}</strong> 人</span>
              {stats.totalBalked > 0 && (
                <span className="text-rose-600">溢出: {stats.totalBalked}</span>
              )}
            </div>
          </div>

          {/* ================= STAGE 2: WAITING QUEUE (中间左：一米线排队等待区) ================= */}
          <div className="col-span-4 flex flex-col justify-between p-4 rounded-2xl border bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
            
            {/* Stage Header */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[10px]">
                    2
                  </span>
                  <span>一米线排队区 (Waiting Line)</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  当前排队: {waitingQueue.length} 人
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                调度规则：<strong className="text-indigo-600 dark:text-indigo-400">{params.discipline} (先到先服务)</strong>
              </p>
            </div>

            {/* Visual Stanchions with Velvet Rope & Queue Avatars */}
            <div className="my-auto py-2">
              
              {/* Queue Stanchion Post Strip */}
              <div className="relative p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-slate-800 min-h-[160px] flex items-center">
                
                {/* Velvet Guide Line (Top & Bottom Red Ropes) */}
                <div className="absolute left-2 right-2 top-2 h-0.5 bg-gradient-to-r from-red-500 via-amber-500 to-indigo-500 opacity-60 rounded-full" />
                <div className="absolute left-2 right-2 bottom-2 h-0.5 bg-gradient-to-r from-red-500 via-amber-500 to-indigo-500 opacity-60 rounded-full" />

                {/* Queue Customers Line-up */}
                <div className="w-full flex items-center justify-start space-x-3 overflow-x-auto py-2 scrollbar-none">
                  {waitingQueue.length === 0 ? (
                    <div className="w-full flex flex-col items-center justify-center py-6 text-center text-slate-400 space-y-1">
                      <Smile className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                      <div className="text-xs font-medium">队伍通畅，当前暂无等待顾客</div>
                      <div className="text-[10px]">新顾客到达后可直通服务台</div>
                    </div>
                  ) : (
                    waitingQueue.slice(0, 6).map((cust, idx) => {
                      const theme = getAvatarTheme(cust.id);
                      const waitTime = Math.max(0, stats.clock - cust.arrivalTime);
                      const isFirstInLine = idx === 0;

                      return (
                        <div
                          key={cust.id}
                          className={`shrink-0 flex flex-col items-center p-2 rounded-xl border transition-all duration-200 relative group cursor-pointer ${
                            isFirstInLine 
                              ? 'bg-indigo-50/80 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 shadow-xs ring-2 ring-indigo-400/20' 
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                          style={{
                            transform: isPlaying ? `translateY(${Math.sin((tick + idx * 40) * 0.08) * 2}px)` : 'none'
                          }}
                        >
                          {/* Priority / Sequence Badge */}
                          <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full bg-slate-800 text-white text-[8px] font-mono shadow-xs">
                            #{idx + 1}
                          </div>

                          {/* SVG Character Avatar (小人) */}
                          <svg width="32" height="46" viewBox="0 0 32 46" className="drop-shadow-xs mt-1">
                            {/* Head */}
                            <circle cx="16" cy="9" r="6" fill={theme.skin} />
                            {/* Hair */}
                            <path d="M11 7 Q16 2 21 7 Q20 3 16 3 Q12 3 11 7 Z" fill={theme.hair} />
                            {/* Torso */}
                            <rect x="10" y="15" width="12" height="16" rx="3" fill={theme.shirt} />
                            {/* Arms */}
                            <rect x="6" y="16" width="3.5" height="10" rx="1.5" fill={theme.body} />
                            <rect x="22.5" y="16" width="3.5" height="10" rx="1.5" fill={theme.body} />
                            {/* Legs */}
                            <rect x="11" y="31" width="3.5" height="13" rx="1.5" fill="#1e293b" />
                            <rect x="17.5" y="31" width="3.5" height="13" rx="1.5" fill="#1e293b" />
                          </svg>

                          {/* ID Badge */}
                          {showBadges && (
                            <span className="mt-1 text-[9px] font-mono font-bold text-slate-700 dark:text-slate-300">
                              C-{cust.id}
                            </span>
                          )}

                          {/* Waiting Timer Badge */}
                          {showTimers && (
                            <span className="text-[8px] font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                              {waitTime.toFixed(1)}s
                            </span>
                          )}

                          {/* First in Line Callout */}
                          {isFirstInLine && (
                            <div className="absolute -bottom-2 px-1.5 py-0.2 rounded bg-indigo-600 text-white text-[8px] font-sans font-bold shadow-xs whitespace-nowrap">
                              下一位就绪
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}

                  {waitingQueue.length > 6 && (
                    <div className="shrink-0 flex flex-col items-center justify-center p-2 text-xs font-mono text-indigo-600 font-bold bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-dashed border-indigo-300 px-3">
                      <span>+{waitingQueue.length - 6}</span>
                      <span className="text-[9px] font-sans font-normal text-slate-400">人等待中</span>
                    </div>
                  )}
                </div>

              </div>

            </div>

            {/* Waiting Footer Status */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[10px] text-slate-500 font-mono">
              <span>理论队长 Lq: <strong className="text-slate-900 dark:text-white">{metrics.Lq.toFixed(2)}</strong></span>
              <span>平均等待 Wq: <strong className="text-indigo-600 dark:text-indigo-400">{metrics.Wq.toFixed(2)}</strong>s</span>
            </div>
          </div>

          {/* ================= STAGE 3: SERVICE COUNTERS (中间右：多服务台窗口办理) ================= */}
          <div className="col-span-3 flex flex-col justify-between p-4 rounded-2xl border bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
            
            {/* Stage Header */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-400 flex items-center justify-center text-[10px]">
                    3
                  </span>
                  <span>服务台窗口 (Service Bays)</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                  {busyCount} / {params.c} 繁忙
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                服务率 μ = {params.mu} | 强度 ρ = {(metrics.rho * 100).toFixed(1)}%
              </p>
            </div>

            {/* Visual Service Cubicle Desks */}
            <div className="my-auto py-2 space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
              {servers.map((server) => {
                const isBusy = server.currentCustomer !== null;
                const cust = server.currentCustomer;
                const theme = cust ? getAvatarTheme(cust.id) : null;

                return (
                  <div
                    key={server.id}
                    className={`p-2.5 rounded-xl border transition-all relative ${
                      isBusy
                        ? 'bg-gradient-to-r from-indigo-50/90 to-cyan-50/70 dark:from-indigo-950/40 dark:to-cyan-950/30 border-indigo-300 dark:border-indigo-700 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {/* Desk Titlebar */}
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center space-x-1.5">
                        <ServerIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                          窗口 #{server.id}
                        </span>
                      </div>

                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-medium flex items-center gap-1 ${
                          isBusy
                            ? 'bg-indigo-600 text-white animate-pulse'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isBusy ? 'bg-emerald-300' : 'bg-slate-400'}`} />
                        {isBusy ? '服务中' : '空闲待命'}
                      </span>
                    </div>

                    {/* Desk Animation Scene: Sitting Teller + Active Customer (小人) */}
                    <div className="flex items-center justify-between py-1 px-1 bg-white/70 dark:bg-slate-900/60 rounded-lg border border-slate-200/70 dark:border-slate-800">
                      
                      {/* Left: Sitting Teller / Operator */}
                      <div className="flex items-center space-x-1.5">
                        <svg width="22" height="26" viewBox="0 0 22 26">
                          <circle cx="11" cy="6" r="4.5" fill="#fde68a" />
                          <path d="M7 5 Q11 2 15 5 Z" fill="#334155" />
                          <rect x="6" y="11" width="10" height="12" rx="2" fill="#475569" />
                          {/* Headset */}
                          <path d="M6 6 A5 5 0 0 1 16 6" fill="none" stroke="#6366f1" strokeWidth="1" />
                        </svg>
                        <span className="text-[9px] text-slate-400 font-mono">柜员</span>
                      </div>

                      {/* Desk Divider Glass */}
                      <div className="h-6 w-px bg-slate-300 dark:bg-slate-700" />

                      {/* Right: Served Customer (小人) */}
                      {isBusy && cust && theme ? (
                        <div className="flex items-center space-x-1.5 animate-in fade-in zoom-in-95 duration-150">
                          <span className="text-[9px] font-mono text-indigo-700 dark:text-indigo-300 font-bold">
                            C-{cust.id}
                          </span>
                          <svg width="22" height="26" viewBox="0 0 22 26">
                            <circle cx="11" cy="6" r="4.5" fill={theme.skin} />
                            <path d="M7 5 Q11 2 15 5 Z" fill={theme.hair} />
                            <rect x="6" y="11" width="10" height="12" rx="2" fill={theme.shirt} />
                          </svg>
                        </div>
                      ) : (
                        <div className="text-[9px] text-slate-400 font-sans italic">
                          请下一位就座
                        </div>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-2 w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-100"
                        style={{ width: `${(server.progress || 0) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Service Footer Status */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[10px] text-slate-500 font-mono">
              <span>在服总数: <strong className="text-slate-900 dark:text-white">{busyCount}</strong> 人</span>
              <span>单台利用率: <strong>{((busyCount / params.c) * 100).toFixed(0)}%</strong></span>
            </div>
          </div>

          {/* ================= STAGE 4: DEPARTURE EXIT (右侧：完成服务离开通道) ================= */}
          <div className="col-span-2 flex flex-col justify-between p-4 rounded-2xl border bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
            
            {/* Stage Header */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[10px]">
                    4
                  </span>
                  <span>离场通道 (Exit)</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                服务完成离开系统
              </p>
            </div>

            {/* Exit Gate with Happy Walking Customer (小人) */}
            <div className="my-auto py-4 flex flex-col items-center justify-center space-y-3">
              
              <div className="relative w-32 h-28 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/20 flex flex-col items-center justify-center p-2">
                <div className="absolute -top-3 px-2 py-0.5 rounded bg-slate-800 text-white font-mono text-[9px] font-bold flex items-center gap-1 shadow-sm">
                  <LogOut className="w-2.5 h-2.5" />
                  <span>EXIT 出口</span>
                </div>

                {/* Animated Happy Customer (小人) */}
                <div 
                  className="flex flex-col items-center transition-transform duration-300"
                  style={{
                    transform: isPlaying ? `translateY(${Math.sin((tick + 100) * 0.1) * 3}px)` : 'none'
                  }}
                >
                  <svg width="32" height="46" viewBox="0 0 32 46" className="drop-shadow-xs">
                    {/* Head */}
                    <circle cx="16" cy="9" r="6" fill="#fde68a" />
                    {/* Hair */}
                    <path d="M11 7 Q16 2 21 7 Z" fill="#334155" />
                    {/* Torso */}
                    <rect x="10" y="15" width="12" height="16" rx="3" fill="#10b981" />
                    {/* Checkmark Badge */}
                    <circle cx="16" cy="22" r="3" fill="#ffffff" />
                    {/* Arms */}
                    <rect x="6" y="16" width="3.5" height="10" rx="1.5" fill="#059669" />
                    <rect x="22.5" y="16" width="3.5" height="10" rx="1.5" fill="#059669" />
                    {/* Legs */}
                    <rect x="11" y="31" width="3.5" height="13" rx="1.5" fill="#1e293b" />
                    <rect x="17.5" y="31" width="3.5" height="13" rx="1.5" fill="#1e293b" />
                  </svg>

                  <span className="mt-1 px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-[8px] font-mono font-bold flex items-center gap-0.5">
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                    离场
                  </span>
                </div>

              </div>

            </div>

            {/* Exit Footer Status */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[10px] text-slate-500 font-mono">
              <span>已服务离场: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{stats.totalServed}</strong></span>
            </div>
          </div>

        </div>

        {/* Bottom Flow Caption Bar */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
          <div className="flex items-center space-x-2">
            <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>动态排队流全周期推演：</span>
            </span>
            <span className="hidden sm:inline text-[11px]">
              到达(Poisson) ➔ 一米线排队({params.discipline}) ➔ 服务窗口(Negative Exponential μ) ➔ 离场(Departure)
            </span>
          </div>

          <div className="flex items-center space-x-3 font-mono text-[11px]">
            <span>系统总队长 L: <strong className="text-slate-800 dark:text-slate-200">{stats.avgL.toFixed(2)}</strong></span>
            <span>平均逗留时间 W: <strong className="text-indigo-600 dark:text-indigo-400">{stats.avgW.toFixed(2)}</strong>s</span>
          </div>
        </div>

      </div>
    </div>
  );
};
