import React, { useState, useEffect, useRef } from 'react';
import { QueueSystemParams, QueueMetrics, SimulationStats } from '../types';
import { QueueSimulator } from '../lib/simulationEngine';
import { MathFormula } from './MathFormula';
import { QueuingSceneAnimation } from './QueuingSceneAnimation';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  FastForward, 
  StepForward, 
  Users, 
  CheckCircle2, 
  Clock, 
  Activity, 
  Server as ServerIcon,
  UserX,
  Gauge
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from 'recharts';

interface SimulationSandboxTabProps {
  params: QueueSystemParams;
  metrics: QueueMetrics;
}

export const SimulationSandboxTab: React.FC<SimulationSandboxTabProps> = ({
  params,
  metrics,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0); // 0.5x, 1x, 2x, 4x
  
  // Simulator instance ref
  const simRef = useRef<QueueSimulator>(new QueueSimulator(params));
  const [stats, setStats] = useState<SimulationStats>(simRef.current.getStats());
  const [waitingQueue, setWaitingQueue] = useState(simRef.current.waitingQueue);
  const [servers, setServers] = useState(simRef.current.servers);
  const [completedCount, setCompletedCount] = useState(0);

  // Sync simulator if params change
  useEffect(() => {
    simRef.current.reset(params);
    refreshUIState();
  }, [params]);

  const refreshUIState = () => {
    const s = simRef.current.getStats();
    setStats(s);
    setWaitingQueue([...simRef.current.waitingQueue]);
    setServers([...simRef.current.servers]);
    setCompletedCount(simRef.current.completedCustomers.length);
  };

  // Animation frame loop
  useEffect(() => {
    let animationFrameId: number;
    let lastTimestamp = performance.now();

    const loop = (timestamp: number) => {
      if (isPlaying) {
        const deltaMs = timestamp - lastTimestamp;
        // Map wall clock time to simulation time based on speed
        const dt = (deltaMs / 1000) * speedMultiplier;
        simRef.current.step(Math.min(0.5, dt));
        refreshUIState();
      }
      lastTimestamp = timestamp;
      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, speedMultiplier]);

  const handleStep = () => {
    simRef.current.step(0.5);
    refreshUIState();
  };

  const handleFastForward = (customers: number = 1000) => {
    simRef.current.fastForward(customers);
    refreshUIState();
  };

  const handleReset = () => {
    setIsPlaying(false);
    simRef.current.reset();
    refreshUIState();
  };

  // Error percentage helper
  const calcError = (empirical: number, theoretical: number) => {
    if (!metrics.isStable || theoretical === 0 || !isFinite(theoretical)) return '-';
    const err = Math.abs((empirical - theoretical) / theoretical) * 100;
    return `${err.toFixed(1)}%`;
  };

  return (
    <div className="space-y-6">
      {/* Top Simulation Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        
        {/* Playback Controls */}
        <div className="flex items-center space-x-2">
          <button
            id="sim-play-pause-btn"
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold shadow-xs transition-all ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? '暂停仿真' : '开始仿真'}</span>
          </button>

          <button
            id="sim-step-btn"
            onClick={handleStep}
            disabled={isPlaying}
            className="flex items-center space-x-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 rounded-lg text-xs font-medium transition-all"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>单步步进</span>
          </button>

          <button
            id="sim-fastforward-btn"
            onClick={() => handleFastForward(1500)}
            className="flex items-center space-x-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-all"
          >
            <FastForward className="w-3.5 h-3.5 text-indigo-600" />
            <span>蒙特卡洛极速采样 (1500人)</span>
          </button>

          <button
            id="sim-reset-btn"
            onClick={handleReset}
            className="flex items-center space-x-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置</span>
          </button>
        </div>

        {/* Speed Multiplier Slices */}
        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-500 flex items-center space-x-1">
            <Gauge className="w-3.5 h-3.5 text-slate-400" />
            <span>仿真速率:</span>
          </span>
          {[0.5, 1.0, 2.0, 4.0].map((s) => (
            <button
              key={s}
              onClick={() => setSpeedMultiplier(s)}
              className={`px-2.5 py-1 rounded-md font-mono font-medium transition-all ${
                speedMultiplier === s
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Clock & Customers Count */}
        <div className="flex items-center space-x-4 text-xs font-mono text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
          <div>仿真时钟: <span className="font-semibold text-slate-900">{stats.clock.toFixed(1)}s</span></div>
          <div>到达数: <span className="font-semibold text-slate-900">{stats.totalArrived}</span></div>
          <div>离场数: <span className="font-semibold text-emerald-600">{stats.totalServed}</span></div>
          {stats.totalBalked > 0 && (
            <div className="text-rose-600">溢出丢失: <span className="font-semibold">{stats.totalBalked}</span></div>
          )}
        </div>
      </div>

      {/* Visual Animated 2D Queue Canvas */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4 overflow-hidden">
        <div className="flex justify-between items-center pb-2 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              离散事件排队现场二维推演沙盘 (2D Visual Queue Stage)
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            排队规则: {params.discipline} | 服务台: {params.c} 台
          </span>
        </div>

        {/* Stage Layout: Arrival -> Queue Lane -> Server Bays -> Departure */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-50/70 p-6 rounded-xl border border-slate-200/80 min-h-[220px]">
          
          {/* Section 1: Arrival Gate (2 Cols) */}
          <div className="md:col-span-2 flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-slate-800">顾客到达入口</div>
            <div className="text-[11px] text-slate-500 font-mono text-center">
              λ = {params.lambda} 人/单位时间
            </div>
            <div className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-mono">
              Poisson 时钟运转中
            </div>
          </div>

          {/* Section 2: Waiting Queue Lane (5 Cols) */}
          <div className="md:col-span-5 flex flex-col p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-800 flex items-center space-x-1.5">
                <span>排队等待区 (Waiting Lane)</span>
                <span className="px-2 py-0.2 rounded-full bg-indigo-50 text-indigo-700 font-mono text-[11px]">
                  {waitingQueue.length} 人排队
                </span>
              </span>
              {params.K !== null && (
                <span className="text-[11px] font-mono text-slate-400">
                  容量: {waitingQueue.length} / {params.K - params.c}
                </span>
              )}
            </div>

            {/* Waiting Queue Visual Slot Strip */}
            <div className="min-h-16 flex items-center space-x-2 overflow-x-auto p-2 bg-slate-50 rounded-lg border border-dashed border-slate-200 scrollbar-none">
              {waitingQueue.length === 0 ? (
                <div className="w-full text-center text-xs text-slate-400 py-3">
                  队列当前为空，无需等待即刻进入服务台
                </div>
              ) : (
                waitingQueue.slice(0, 10).map((cust, idx) => (
                  <div
                    key={cust.id}
                    className="shrink-0 flex flex-col items-center justify-center w-12 h-14 rounded-lg bg-white border border-slate-200 shadow-xs transition-all transform animate-in fade-in zoom-in-95 duration-200"
                  >
                    <div
                      className="w-4 h-4 rounded-full mb-1"
                      style={{ backgroundColor: cust.avatarColor }}
                    />
                    <span className="text-[10px] font-mono font-medium text-slate-700">#{cust.id}</span>
                    <span className="text-[9px] font-mono text-indigo-600">
                      {(stats.clock - cust.arrivalTime).toFixed(1)}s
                    </span>
                  </div>
                ))
              )}
              {waitingQueue.length > 10 && (
                <div className="shrink-0 text-xs font-mono text-slate-500 font-medium px-2">
                  +{waitingQueue.length - 10} 人
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Server Bays (5 Cols) */}
          <div className="md:col-span-5 flex flex-col p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-800 flex items-center space-x-1.5">
                <ServerIcon className="w-4 h-4 text-indigo-600" />
                <span>服务台组 (c = {params.c} 台)</span>
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                服务率 μ = {params.mu}
              </span>
            </div>

            {/* Individual Server Status Rows */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {servers.map((server) => {
                const isBusy = server.currentCustomer !== null;
                return (
                  <div
                    key={server.id}
                    className={`p-2.5 rounded-lg border text-xs transition-all ${
                      isBusy
                        ? 'bg-indigo-50/60 border-indigo-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-semibold text-slate-800">
                          服务台 #{server.id}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                            isBusy
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isBusy ? '正在服务' : '空闲空候'}
                        </span>
                      </div>

                      {isBusy && server.currentCustomer && (
                        <span className="text-[11px] font-mono text-indigo-800 font-medium">
                          正在服务: 顾客 #{server.currentCustomer.id}
                        </span>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 transition-all duration-100"
                        style={{ width: `${server.progress * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Empirical Statistics vs Theoretical Values Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 Cols: Metric Comparison Matrix */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              理论稳态解 vs 蒙特卡洛仿真采样对比矩阵
            </h3>
            <span className="text-xs font-mono text-slate-500">
              已完成采样: {stats.totalServed} 顾客
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-mono">
                  <th className="pb-2 font-medium">指标名称 (KPI)</th>
                  <th className="pb-2 font-medium">理论解析值 (Analytical)</th>
                  <th className="pb-2 font-medium">仿真经验值 (Empirical)</th>
                  <th className="pb-2 font-medium">相对误差 Δ%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {/* L */}
                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 font-sans font-medium text-slate-800">平均队长 L</td>
                  <td className="py-2.5">{metrics.isStable ? metrics.L.toFixed(3) : '∞ (发散)'}</td>
                  <td className="py-2.5 font-semibold text-indigo-700">{stats.avgL.toFixed(3)}</td>
                  <td className="py-2.5 text-slate-600">{calcError(stats.avgL, metrics.L)}</td>
                </tr>

                {/* Lq */}
                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 font-sans font-medium text-slate-800">平均排队队长 Lq</td>
                  <td className="py-2.5">{metrics.isStable ? metrics.Lq.toFixed(3) : '∞ (发散)'}</td>
                  <td className="py-2.5 font-semibold text-indigo-700">{stats.avgLq.toFixed(3)}</td>
                  <td className="py-2.5 text-slate-600">{calcError(stats.avgLq, metrics.Lq)}</td>
                </tr>

                {/* W */}
                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 font-sans font-medium text-slate-800">平均逗留时间 W</td>
                  <td className="py-2.5">{metrics.isStable ? metrics.W.toFixed(3) : '∞ (发散)'}</td>
                  <td className="py-2.5 font-semibold text-indigo-700">{stats.avgW.toFixed(3)}</td>
                  <td className="py-2.5 text-slate-600">{calcError(stats.avgW, metrics.W)}</td>
                </tr>

                {/* Wq */}
                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 font-sans font-medium text-slate-800">平均排队时间 Wq</td>
                  <td className="py-2.5">{metrics.isStable ? metrics.Wq.toFixed(3) : '∞ (发散)'}</td>
                  <td className="py-2.5 font-semibold text-indigo-700">{stats.avgWq.toFixed(3)}</td>
                  <td className="py-2.5 text-slate-600">{calcError(stats.avgWq, metrics.Wq)}</td>
                </tr>

                {/* Rho */}
                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 font-sans font-medium text-slate-800">服务台利用率 ρ</td>
                  <td className="py-2.5">{(metrics.rho * 100).toFixed(2)}%</td>
                  <td className="py-2.5 font-semibold text-indigo-700">{(stats.serverUtilization * 100).toFixed(2)}%</td>
                  <td className="py-2.5 text-slate-600">{calcError(stats.serverUtilization, metrics.rho)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-slate-400">
            * 提示：随着仿真时钟推进和采样样本量 N 增大（大数定律与遍历性定理），经验统计值将高精度渐近收敛于理论稳态解。
          </p>
        </div>

        {/* Right 5 Cols: Real-time Time-Series Curve */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            瞬态排队队长演化曲线 Lq(t)
          </h3>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.timeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" unit="s" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip
                  formatter={(val: any, name: any) => [val, name === 'queueLength' ? '等待人数 Lq' : '系统总人数 L']}
                  contentStyle={{ backgroundColor: '#1e293b', color: '#fff', borderRadius: '8px', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="queueLength" stroke="#6366f1" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="systemLength" stroke="#10b981" strokeWidth={1.2} strokeDasharray="3 3" dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="flex justify-between text-xs text-slate-500">
            <span className="flex items-center">
              <span className="w-2.5 h-0.5 bg-indigo-600 mr-1.5"></span> 排队人数 Lq(t)
            </span>
            <span className="flex items-center">
              <span className="w-2.5 h-0.5 bg-emerald-500 mr-1.5"></span> 系统总人数 L(t)
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Panoramic Queuing Scene Animation (从左到右 排队场景拟真动画推演) */}
      <QueuingSceneAnimation
        params={params}
        metrics={metrics}
        stats={stats}
        waitingQueue={waitingQueue}
        servers={servers}
        isPlaying={isPlaying}
        speedMultiplier={speedMultiplier}
      />
    </div>
  );
};
