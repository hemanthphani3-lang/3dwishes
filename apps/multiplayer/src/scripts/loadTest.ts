import { MultiplayerMessageType } from '@experience-platform/multiplayer-protocol';

interface LoadTestOptions {
  serverUrl: string;
  clientCount: number;
  durationSeconds: number;
  moveIntervalMs: number;
  pingIntervalMs: number;
}

interface LoadTestReport {
  targetClients: number;
  successfulJoins: number;
  connectionErrors: number;
  packetsSent: number;
  packetsReceived: number;
  rttSamples: number;
  minLatencyMs: number;
  avgLatencyMs: number;
  medianLatencyMs: number;
  p95LatencyMs: number;
  maxLatencyMs: number;
  durationSeconds: number;
  packetRatePerSec: number;
  passedQualityGate: boolean;
}

class SimulatedVisitor {
  public index: number;
  public ws: WebSocket | null = null;
  public sessionId: string = '';
  public isJoined: boolean = false;
  public packetsSent = 0;
  public packetsReceived = 0;
  public latencies: number[] = [];
  private pingTimes = new Map<number, number>();
  private moveTimer: any = null;
  private pingTimer: any = null;
  private posX: number;
  private posZ: number;
  private angle: number;

  constructor(index: number) {
    this.index = index;
    this.angle = (index / 20) * 2 * Math.PI;
    this.posX = Math.cos(this.angle) * 5;
    this.posZ = Math.sin(this.angle) * 5;
  }

  async connect(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        this.ws = new WebSocket(url);

        const timeout = setTimeout(() => {
          if (!this.isJoined) resolve(false);
        }, 8000);

        this.ws.onopen = () => {
          // Send join authentication
          const guestName = `Visitor_${(this.index + 1).toString().padStart(2, '0')}`;
          const joinMsg = JSON.stringify({
            type: MultiplayerMessageType.JOIN_AUTH,
            payload: {
              guestName,
              avatarConfig: {
                preset: 'avatar-classic-curator',
                hairStyle: 'parted-classic',
                hairColor: '#2C2219',
                clothingPreset: 'tweed-jacket',
                clothingColor: '#46372A',
                skinTone: '#F4D0B4',
                accessories: [],
              },
            },
          });
          this.ws?.send(joinMsg);
          this.packetsSent++;
        };

        this.ws.onmessage = (event) => {
          this.packetsReceived++;
          try {
            const data = JSON.parse(event.data.toString());

            if (data.type === MultiplayerMessageType.ROOM_INIT) {
              this.sessionId = data.payload.selfSessionId;
              this.isJoined = true;
              clearTimeout(timeout);
              resolve(true);
            } else if (data.type === MultiplayerMessageType.PONG) {
              const clientSentTime = this.pingTimes.get(data.payload.timestamp);
              if (clientSentTime) {
                const rtt = Date.now() - clientSentTime;
                this.latencies.push(rtt);
                this.pingTimes.delete(data.payload.timestamp);
              }
            }
          } catch {
            // Ignore parse errors
          }
        };

        this.ws.onerror = () => {
          clearTimeout(timeout);
          resolve(false);
        };

        this.ws.onclose = () => {
          this.stopSimulating();
        };
      } catch (err) {
        resolve(false);
      }
    });
  }

  startSimulating(moveIntervalMs: number, pingIntervalMs: number) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    // 1. Move simulation (circular path walking around museum)
    this.moveTimer = setInterval(() => {
      if (this.ws?.readyState !== WebSocket.OPEN) return;

      this.angle += 0.05;
      this.posX = Math.cos(this.angle) * 6;
      this.posZ = Math.sin(this.angle) * 6;

      const moveMsg = JSON.stringify({
        type: MultiplayerMessageType.MOVE_INPUT,
        payload: {
          position: [Number(this.posX.toFixed(2)), 0, Number(this.posZ.toFixed(2))],
          rotation: [0, Number(this.angle.toFixed(2)), 0],
          animationState: 'walking',
          timestamp: Date.now(),
        },
      });

      this.ws.send(moveMsg);
      this.packetsSent++;
    }, moveIntervalMs);

    // 2. Ping latency measurement
    this.pingTimer = setInterval(() => {
      if (this.ws?.readyState !== WebSocket.OPEN) return;

      const now = Date.now();
      this.pingTimes.set(now, now);

      const pingMsg = JSON.stringify({
        type: MultiplayerMessageType.PING,
        payload: { timestamp: now },
      });

      this.ws.send(pingMsg);
      this.packetsSent++;
    }, pingIntervalMs);
  }

  stopSimulating() {
    if (this.moveTimer) clearInterval(this.moveTimer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.moveTimer = null;
    this.pingTimer = null;
  }

  disconnect() {
    this.stopSimulating();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
  }
}

export async function runLoadTest(options: Partial<LoadTestOptions> = {}): Promise<LoadTestReport> {
  const config: LoadTestOptions = {
    serverUrl: options.serverUrl || 'ws://localhost:2567/experiences/load-test-museum',
    clientCount: options.clientCount || 20,
    durationSeconds: options.durationSeconds || 10,
    moveIntervalMs: options.moveIntervalMs || 100, // 10Hz per client = 200 moves/sec total
    pingIntervalMs: options.pingIntervalMs || 500, // 2 pings/sec per client
  };

  console.log(`\n================================================================`);
  console.log(`🚀 STARTING MULTIPLAYER 20-CLIENT LOAD TEST`);
  console.log(`Target Server: ${config.serverUrl}`);
  console.log(`Concurrent Visitors: ${config.clientCount}`);
  console.log(`Duration: ${config.durationSeconds}s | Move Rate: ${1000 / config.moveIntervalMs}Hz`);
  console.log(`================================================================\n`);

  const clients: SimulatedVisitor[] = [];
  for (let i = 0; i < config.clientCount; i++) {
    clients.push(new SimulatedVisitor(i));
  }

  // Phase 1: Staggered Connection & Join (25ms stagger)
  console.log(`[Phase 1] Connecting ${config.clientCount} concurrent visitors...`);
  const joinPromises = clients.map(async (client, i) => {
    await new Promise((r) => setTimeout(r, i * 25));
    return client.connect(config.serverUrl);
  });

  const joinResults = await Promise.all(joinPromises);
  const successfulJoins = joinResults.filter(Boolean).length;
  const connectionErrors = config.clientCount - successfulJoins;

  console.log(`[Phase 1 Complete] Connected: ${successfulJoins}/${config.clientCount} clients (${connectionErrors} errors).\n`);

  if (successfulJoins === 0) {
    throw new Error('Failed to connect any clients. Ensure multiplayer server is running on ws://localhost:2567');
  }

  // Phase 2: High-frequency simulation execution
  console.log(`[Phase 2] Simulating movements and measuring WebSocket latency for ${config.durationSeconds}s...`);
  for (const client of clients) {
    if (client.isJoined) {
      client.startSimulating(config.moveIntervalMs, config.pingIntervalMs);
    }
  }

  // Send a few broadcast chat messages across clients
  const chatInterval = setInterval(() => {
    const randomClient = clients[Math.floor(Math.random() * clients.length)];
    if (randomClient?.ws && randomClient.ws.readyState === WebSocket.OPEN) {
      randomClient.ws.send(
        JSON.stringify({
          type: MultiplayerMessageType.SEND_CHAT,
          payload: { content: `Museum reflection from Visitor #${randomClient.index + 1}` },
        })
      );
      randomClient.packetsSent++;
    }
  }, 2000);

  // Wait for test duration
  await new Promise((r) => setTimeout(r, config.durationSeconds * 1000));
  clearInterval(chatInterval);

  console.log(`[Phase 2 Complete] Simulation completed. Harvesting metrics...\n`);

  // Phase 3: Gather metrics and disconnect
  let totalPacketsSent = 0;
  let totalPacketsReceived = 0;
  const allLatencies: number[] = [];

  for (const client of clients) {
    totalPacketsSent += client.packetsSent;
    totalPacketsReceived += client.packetsReceived;
    allLatencies.push(...client.latencies);
    client.disconnect();
  }

  // Calculate latency percentiles
  allLatencies.sort((a, b) => a - b);
  const count = allLatencies.length;
  const minLatency: number = count > 0 ? (allLatencies[0] ?? 0) : 0;
  const maxLatency: number = count > 0 ? (allLatencies[count - 1] ?? 0) : 0;
  const avgLatency: number = count > 0 ? Math.round(allLatencies.reduce((a, b) => a + b, 0) / count) : 0;
  const medianLatency: number = count > 0 ? (allLatencies[Math.floor(count * 0.5)] ?? 0) : 0;
  const p95Latency: number = count > 0 ? (allLatencies[Math.floor(count * 0.95)] ?? 0) : 0;
  const packetRate = Math.round((totalPacketsSent + totalPacketsReceived) / config.durationSeconds);

  // Quality Gates
  // 1. All target clients must successfully connect and join (100%)
  // 2. Median RTT latency < 50ms
  // 3. 0 fatal connection drops during run
  const passedQualityGate =
    successfulJoins === config.clientCount &&
    medianLatency <= 50 &&
    connectionErrors === 0;

  const report: LoadTestReport = {
    targetClients: config.clientCount,
    successfulJoins,
    connectionErrors,
    packetsSent: totalPacketsSent,
    packetsReceived: totalPacketsReceived,
    rttSamples: count,
    minLatencyMs: minLatency,
    avgLatencyMs: avgLatency,
    medianLatencyMs: medianLatency,
    p95LatencyMs: p95Latency,
    maxLatencyMs: maxLatency,
    durationSeconds: config.durationSeconds,
    packetRatePerSec: packetRate,
    passedQualityGate,
  };

  console.log(`================================================================`);
  console.log(`📊 MULTIPLAYER LOAD TEST RESULTS & BENCHMARK SUMMARY`);
  console.log(`================================================================`);
  console.log(`Clients Joined:       ${report.successfulJoins} / ${report.targetClients} (${((report.successfulJoins / report.targetClients) * 100).toFixed(1)}%)`);
  console.log(`Connection Drops:     ${report.connectionErrors}`);
  console.log(`Total Packets Sent:   ${report.packetsSent.toLocaleString()}`);
  console.log(`Total Packets Recv:   ${report.packetsReceived.toLocaleString()}`);
  console.log(`Aggregate Throughput: ${report.packetRatePerSec.toLocaleString()} packets/sec`);
  console.log(`Latency Samples:      ${report.rttSamples.toLocaleString()}`);
  console.log(`Min Latency:          ${report.minLatencyMs} ms`);
  console.log(`Average Latency:      ${report.avgLatencyMs} ms`);
  console.log(`Median Latency:       ${report.medianLatencyMs} ms (Gate: < 50ms)`);
  console.log(`P95 Latency:          ${report.p95LatencyMs} ms`);
  console.log(`Max Latency:          ${report.maxLatencyMs} ms`);
  console.log(`================================================================`);
  console.log(`QUALITY GATE STATUS:  ${report.passedQualityGate ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`================================================================\n`);

  return report;
}

// Direct CLI execution
if (import.meta.main || process.argv[1]?.includes('loadTest')) {
  runLoadTest()
    .then((report) => {
      if (!report.passedQualityGate) {
        process.exit(1);
      }
      process.exit(0);
    })
    .catch((err) => {
      console.error('Fatal load test error:', err);
      process.exit(1);
    });
}
