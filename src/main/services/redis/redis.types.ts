import type { RedisOptions } from "ioredis";

export interface RedisConnection {
  url: string;
  port: string | number;
  options?: RedisOptions;
}

export interface AbstractedQueueData {
  active: number;
  waiting: number;
  completed: number;
}
