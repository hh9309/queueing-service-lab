export type ArrivalDistribution = 'M' | 'D' | 'Ek' | 'G';
export type ServiceDistribution = 'M' | 'D' | 'Ek' | 'G';
export type QueueDiscipline = 'FCFS' | 'LCFS' | 'SIRO' | 'PRIORITY' | 'RR';
export type QueueModelType = 'M/M/1' | 'M/M/c' | 'M/M/1/K' | 'M/M/c/K' | 'M/M/c/c' | 'M/M/c/inf/M' | 'M/G/1' | 'M/D/1' | string;

export interface QueueSystemParams {
  modelType: QueueModelType; // e.g. "M/M/1", "M/M/c", "M/M/c/K", "M/G/1", "M/D/1", "M/M/c/c", "M/M/c/inf/M"
  lambda: number; // Arrival rate
  mu: number; // Service rate per server
  c: number; // Number of servers
  K: number | null; // System capacity (null = infinite)
  M: number | null; // Customer population (null = infinite)
  discipline: QueueDiscipline;
  // Specific parameters for G / Ek distributions
  serviceVariance?: number; // For M/G/1 (sigma^2)
  erlangK?: number; // Stage count for Ek
}

export interface QueueMetrics {
  rho: number; // Traffic intensity / server utilization
  p0: number; // Probability system is empty
  pn: number[]; // Distribution P0, P1, ..., Pn (up to n=20 or K)
  L: number; // Average number in system
  Lq: number; // Average number in queue (waiting)
  Ls?: number; // Average number in service
  W: number; // Average time in system (dwell time)
  Wq: number; // Average time in queue (wait time)
  lambdaEff: number; // Effective arrival rate
  pb: number; // Blocking / Loss probability (for finite K or c)
  isStable: boolean; // Is rho < 1 (or finite capacity)
  derivationSteps: {
    title: string;
    latex: string;
    explanation: string;
  }[];
}

export interface BirthDeathState {
  state: number;
  lambda: number; // Transition rate to state+1
  mu: number; // Transition rate from state to state-1
  p: number; // Calculated steady-state probability
}

export interface Customer {
  id: number;
  arrivalTime: number;
  serviceStartTime: number | null;
  departureTime: number | null;
  waitTime: number;
  serviceTime: number;
  serverId: number | null;
  status: 'arriving' | 'waiting' | 'serving' | 'completed' | 'balked';
  priority?: number;
  avatarColor: string;
}

export interface ServerState {
  id: number;
  currentCustomer: Customer | null;
  busyTimeTotal: number;
  servedCount: number;
  progress: number; // 0 to 1
}

export interface SimulationStats {
  clock: number;
  totalArrived: number;
  totalServed: number;
  totalBalked: number;
  avgL: number;
  avgLq: number;
  avgW: number;
  avgWq: number;
  serverUtilization: number;
  timeSeries: {
    time: number;
    queueLength: number;
    systemLength: number;
    busyServers: number;
  }[];
}

export interface CostOptimizationParams {
  c1: number; // Cost per server per unit time
  c2: number; // Cost per customer per unit waiting time
  c3: number; // Cost per lost customer
  fixedCost?: number;
  minC: number;
  maxC: number;
}

export interface CostResultItem {
  c: number;
  serverCost: number;
  waitingCost: number;
  lossCost: number;
  totalCost: number;
  Lq: number;
  Wq: number;
  rho: number;
  isFeasible: boolean;
}

export interface RealWorldCase {
  id: string;
  title: string;
  category: '金融与医疗' | '云计算与IT' | '交通与物流' | '客服呼叫中心' | '智能制造' | '高速公路通行';
  kendallModel: string;
  description: string;
  story: string;
  problemStatement: string;
  defaultParams: QueueSystemParams;
  costParams: CostOptimizationParams;
  targetKpi: {
    metricName: string;
    targetValue: string;
    benchmarkNote: string;
  };
  recommendations: string[];
  tags: string[];
}

export type ActiveTab =
  | 'kendall'
  | 'birth-death'
  | 'metrics'
  | 'simulation'
  | 'optimization'
  | 'cases'
  | 'code'
  | 'ai'
  | 'report';
