import { IpcMain } from "electron";
import { Queties } from "../services/redis/redis.service";

export function registerRedisHandlers(ipcMain: IpcMain, redisService: Queties) {
  ipcMain.handle('redis:getAllQueues', () => redisService.getAllQueues());
  ipcMain.handle('redis:getCategoryQueueData', (_event, queueName: string, jobType: 'waiting' | 'completed' | 'failed') =>
    redisService.getCategoryQueueData(queueName, jobType)
  );
  // ipcMain.handle('redis:refreshConnection', async (_event, connectionConfig) => {
  //   await redisService.close();
  //   await redisService.connect(connectionConfig);
  // }
}