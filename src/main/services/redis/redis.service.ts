import IORedis, { Redis, RedisOptions } from "ioredis";
import type { AbstractedQueueData, RedisConnection } from "./redis.types.ts";
import { Queue } from "bullmq";
import "dotenv/config";

const { REDIS_URL, REDIS_PORT } = process.env;

export class Queties {
  private static instance: Queties;
  private redis: Redis;
  private queuesList: Record<string, AbstractedQueueData>;
  private _queueConnectionOptions: RedisOptions;

  static getInstance(connectionData?: RedisConnection): Queties {
    console.log("Get instance called with connectionData:", REDIS_URL, REDIS_PORT);
    if (!Queties.instance) {
      Queties.instance = new Queties(connectionData);
    }
    return Queties.instance;
  }

  private constructor(connectionData?: RedisConnection) {
    console.log("Constructor called with connectionData:", REDIS_URL, REDIS_PORT, connectionData);
    const redisOptions = {
      host: connectionData?.url || REDIS_URL,
      port: Number(connectionData?.port || REDIS_PORT),
      ...(connectionData?.options ?? {})
    };
    this.redis = new IORedis(redisOptions);
    this._queueConnectionOptions = redisOptions;

    this.queuesList = {};
  }

  getConnection() {
    return this.redis;
  }

  async close() {
    await this.redis.quit();
    this.queuesList = {};
  }

  async getAllQueues() {
    // Since redis.keys is blocking operation using redis.scan
    const queuesSet = new Set();
    let cursor = "0";

    do {
      const [nextCursor, keys] = await this.redis.scan(cursor, "MATCH", "bull:*", "COUNT", 100);
      cursor = nextCursor;
      console.log("Next cursor Scanned keys:", keys, nextCursor);
      keys.forEach(async (item) => {
        const [, queueName] = item.split(":");
        if (queueName && !this.queuesList[queueName]) {
          // Create new Queue instance for each unique queue
          const queueData = new Queue(queueName, { connection: this._queueConnectionOptions });

          const [active, waiting, completed] = await Promise.allSettled([
            queueData.getActiveCount(),
            queueData.getWaitingCount(),
            queueData.getCompletedCount()
          ]).then((results) =>
            results.map((result) => (result.status === "fulfilled" ? result.value : 0))
          );

          this.queuesList[queueName] = { active, waiting, completed };
          queuesSet.add(queueName);
        }
      });
    } while (cursor !== "0");
    console.log("QueueList in getAllQueue updated 2--->", JSON.stringify(this.queuesList));
    return Array.from(queuesSet);
  }

  async obliterateQueue(queueName: string) {
    if (!queueName) {
      throw new Error("🐞 Queue name is required to obliterate a queue");
    }

    if (this.queuesList[queueName]) {
      const queue = new Queue(queueName, { connection: this._queueConnectionOptions });
      await queue.obliterate();
      delete this.queuesList[queueName];
    } else {
      throw new Error(`🐞 Queue ${queueName} does not exist`);
    }
  }

  async getCategoryQueueData(
    queueName: string,
    jobType: "waiting" | "completed" | "failed",
    page = 1,
    pageSize = 10
  ) {
    if (!this.queuesList[queueName]) {
      throw new Error(`🐞 Queue ${queueName} does not exist`);
    }
    const queue = new Queue(queueName, { connection: this._queueConnectionOptions });
    const start = (page - 1) * pageSize;
    const end = page * pageSize - 1;
    const queueData = await queue.getJobs(jobType, start, end);

    return queueData.map((job) => ({
      id: job.id,
      name: job.name,
      data: job.data,
      progress: job.progress,
      timestamp: job.timestamp,
      finishedOn: job.finishedOn,
      failedReason: job.failedReason,
      attemptsMade: job.attemptsMade,
      opts: job.opts,
      stacktrace: job.stacktrace,
      attempts: job.attemptsMade,
      queueName: job.name,
      jobType: jobType,
      createdAt: job.timestamp
    }))
  }
}
