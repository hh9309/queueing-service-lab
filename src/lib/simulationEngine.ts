import { QueueSystemParams, Customer, ServerState, SimulationStats } from '../types';

const AVATAR_COLORS = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#6366f1', // indigo
  '#14b8a6', // teal
];

export class QueueSimulator {
  params: QueueSystemParams;
  clock: number = 0;
  nextCustomerId: number = 1;
  nextArrivalTime: number = 0;
  
  waitingQueue: Customer[] = [];
  servers: ServerState[] = [];
  completedCustomers: Customer[] = [];
  balkedCustomers: Customer[] = [];
  
  // Statistical Accumulators for Time-Weighted metrics (Integral of L(t) dt)
  lastEventTime: number = 0;
  areaUnderL: number = 0; // integral of L(t)
  areaUnderLq: number = 0; // integral of Lq(t)
  areaUnderBusyServers: number = 0; // integral of busy servers
  
  timeSeries: SimulationStats['timeSeries'] = [];
  maxTimeSeriesLength: number = 80;

  constructor(params: QueueSystemParams) {
    this.params = { ...params };
    this.reset();
  }

  reset(newParams?: QueueSystemParams) {
    if (newParams) {
      this.params = { ...newParams };
    }
    this.clock = 0;
    this.nextCustomerId = 1;
    this.lastEventTime = 0;
    this.areaUnderL = 0;
    this.areaUnderLq = 0;
    this.areaUnderBusyServers = 0;
    
    this.waitingQueue = [];
    this.completedCustomers = [];
    this.balkedCustomers = [];
    this.timeSeries = [];

    // Initialize servers
    this.servers = [];
    const serverCount = Math.max(1, this.params.c);
    for (let i = 0; i < serverCount; i++) {
      this.servers.push({
        id: i + 1,
        currentCustomer: null,
        busyTimeTotal: 0,
        servedCount: 0,
        progress: 0,
      });
    }

    // Schedule first arrival
    this.nextArrivalTime = this.sampleInterarrivalTime();
  }

  /**
   * Sample random exponential variable or other distribution
   */
  sampleInterarrivalTime(): number {
    const lam = Math.max(0.001, this.params.lambda);
    if (this.params.modelType.includes('/D/')) {
      return 1 / lam;
    }
    // Exponential distribution: -ln(U) / lambda
    const u = Math.random();
    return -Math.log(1 - u) / lam;
  }

  sampleServiceTime(): number {
    const mu = Math.max(0.001, this.params.mu);
    if (this.params.modelType === 'M/D/1') {
      return 1 / mu;
    }
    if (this.params.modelType === 'M/G/1' && this.params.serviceVariance !== undefined) {
      // Gamma / Log-normal approximation matching mean & variance
      const variance = this.params.serviceVariance;
      if (variance === 0) return 1 / mu;
      // Use Gamma distribution: shape k = mean^2 / var, scale theta = var / mean
      const mean = 1 / mu;
      const k = (mean * mean) / variance;
      const theta = variance / mean;
      // Marsaglia and Tsang method or simple sum for integer k
      return this.sampleGamma(k, theta);
    }
    // Exponential: -ln(U) / mu
    const u = Math.random();
    return -Math.log(1 - u) / mu;
  }

  private sampleGamma(k: number, theta: number): number {
    if (k < 1) {
      return this.sampleGamma(k + 1, theta) * Math.pow(Math.random(), 1 / k);
    }
    const d = k - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    while (true) {
      let z = 0;
      let v = 0;
      do {
        // Standard normal
        const u1 = Math.random();
        const u2 = Math.random();
        z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
        v = 1 + c * z;
      } while (v <= 0);
      v = v * v * v;
      const u = Math.random();
      if (u < 1 - 0.0331 * z * z * z * z) {
        return d * v * theta;
      }
      if (Math.log(u) < 0.5 * z * z + d * (1 - v + Math.log(v))) {
        return d * v * theta;
      }
    }
  }

  /**
   * Advance simulation by dt time units
   */
  step(dt: number): void {
    if (dt <= 0) return;
    const targetClock = this.clock + dt;

    while (this.clock < targetClock) {
      // Find next event time: either an arrival or the earliest server departure
      let earliestEventTime = this.nextArrivalTime;
      let eventType: 'arrival' | 'departure' = 'arrival';
      let serverWithDeparture: ServerState | null = null;

      for (const server of this.servers) {
        if (server.currentCustomer && server.currentCustomer.departureTime !== null) {
          if (server.currentCustomer.departureTime < earliestEventTime) {
            earliestEventTime = server.currentCustomer.departureTime;
            eventType = 'departure';
            serverWithDeparture = server;
          }
        }
      }

      if (earliestEventTime > targetClock) {
        // No discrete event before targetClock, simply advance time
        this.updateTimeAccumulators(targetClock);
        this.clock = targetClock;
        this.updateServerProgress();
        break;
      }

      // Process the discrete event at earliestEventTime
      this.updateTimeAccumulators(earliestEventTime);
      this.clock = earliestEventTime;

      if (eventType === 'arrival') {
        this.handleArrival();
      } else if (eventType === 'departure' && serverWithDeparture) {
        this.handleDeparture(serverWithDeparture);
      }

      this.updateServerProgress();
    }

    // Record time series sample
    this.recordTimeSeriesSample();
  }

  private updateTimeAccumulators(newTime: number) {
    const delta = newTime - this.lastEventTime;
    if (delta <= 0) return;

    const busyCount = this.servers.filter(s => s.currentCustomer !== null).length;
    const Lq = this.waitingQueue.length;
    const L = Lq + busyCount;

    this.areaUnderL += L * delta;
    this.areaUnderLq += Lq * delta;
    this.areaUnderBusyServers += busyCount * delta;
    this.lastEventTime = newTime;
  }

  private updateServerProgress() {
    for (const server of this.servers) {
      if (server.currentCustomer && server.currentCustomer.serviceStartTime !== null && server.currentCustomer.departureTime !== null) {
        const total = server.currentCustomer.departureTime - server.currentCustomer.serviceStartTime;
        const elapsed = this.clock - server.currentCustomer.serviceStartTime;
        server.progress = Math.min(1, Math.max(0, total > 0 ? elapsed / total : 1));
      } else {
        server.progress = 0;
      }
    }
  }

  private handleArrival() {
    const customer: Customer = {
      id: this.nextCustomerId++,
      arrivalTime: this.clock,
      serviceStartTime: null,
      departureTime: null,
      waitTime: 0,
      serviceTime: 0,
      serverId: null,
      status: 'arriving',
      avatarColor: AVATAR_COLORS[(this.nextCustomerId - 1) % AVATAR_COLORS.length],
    };

    // Check capacity limit K
    const currentSystemCount = this.waitingQueue.length + this.servers.filter(s => s.currentCustomer !== null).length;
    if (this.params.K !== null && currentSystemCount >= this.params.K) {
      // Customer is balked / dropped due to full buffer
      customer.status = 'balked';
      this.balkedCustomers.push(customer);
    } else {
      // Try to assign to an idle server immediately
      const idleServer = this.servers.find(s => s.currentCustomer === null);
      if (idleServer) {
        this.assignCustomerToServer(customer, idleServer);
      } else {
        customer.status = 'waiting';
        this.waitingQueue.push(customer);
      }
    }

    // Schedule next arrival
    this.nextArrivalTime = this.clock + this.sampleInterarrivalTime();
  }

  private assignCustomerToServer(customer: Customer, server: ServerState) {
    customer.serviceStartTime = this.clock;
    customer.waitTime = this.clock - customer.arrivalTime;
    customer.serviceTime = this.sampleServiceTime();
    customer.departureTime = this.clock + customer.serviceTime;
    customer.serverId = server.id;
    customer.status = 'serving';

    server.currentCustomer = customer;
  }

  private handleDeparture(server: ServerState) {
    const customer = server.currentCustomer;
    if (!customer) return;

    customer.status = 'completed';
    server.busyTimeTotal += customer.serviceTime;
    server.servedCount++;
    this.completedCustomers.push(customer);
    server.currentCustomer = null;

    // Pull next customer from waiting queue
    if (this.waitingQueue.length > 0) {
      const nextCustomer = this.waitingQueue.shift()!;
      this.assignCustomerToServer(nextCustomer, server);
    }
  }

  private recordTimeSeriesSample() {
    const busyServers = this.servers.filter(s => s.currentCustomer !== null).length;
    const queueLength = this.waitingQueue.length;
    const systemLength = queueLength + busyServers;

    if (this.timeSeries.length === 0 || this.clock - this.timeSeries[this.timeSeries.length - 1].time >= 0.5) {
      this.timeSeries.push({
        time: parseFloat(this.clock.toFixed(1)),
        queueLength,
        systemLength,
        busyServers,
      });

      if (this.timeSeries.length > this.maxTimeSeriesLength) {
        this.timeSeries.shift();
      }
    }
  }

  /**
   * Fast forward Monte Carlo simulation by N customers to get quick steady-state statistics
   */
  fastForward(customerCount: number = 2000): void {
    const maxSteps = customerCount * 4;
    let stepCount = 0;
    while (this.completedCustomers.length < customerCount && stepCount < maxSteps) {
      this.step(1.0);
      stepCount++;
    }
  }

  getStats(): SimulationStats {
    const totalTime = Math.max(0.001, this.clock);
    const avgL = this.areaUnderL / totalTime;
    const avgLq = this.areaUnderLq / totalTime;
    const serverUtilization = (this.areaUnderBusyServers / (this.servers.length * totalTime));

    let avgW = 0;
    let avgWq = 0;
    const servedCount = this.completedCustomers.length;
    if (servedCount > 0) {
      const totalWait = this.completedCustomers.reduce((acc, c) => acc + c.waitTime, 0);
      const totalDwell = this.completedCustomers.reduce((acc, c) => acc + (c.waitTime + c.serviceTime), 0);
      avgWq = totalWait / servedCount;
      avgW = totalDwell / servedCount;
    }

    return {
      clock: this.clock,
      totalArrived: this.nextCustomerId - 1,
      totalServed: servedCount,
      totalBalked: this.balkedCustomers.length,
      avgL,
      avgLq,
      avgW,
      avgWq,
      serverUtilization,
      timeSeries: [...this.timeSeries],
    };
  }
}
