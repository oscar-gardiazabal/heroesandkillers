import serverless from 'serverless-http';
import app from '@/app';
import { runGameSchedulerTick } from '@/services/scheduler';

process.env.FONTCONFIG_PATH = '/var/task/fonts';

const httpHandler = serverless(app, {
  binary: ['image/*'],
});

export const handler = async (event: any, context: any) => {
  return httpHandler(event, context);
};

export const cronScheduler = async () => {
  return runGameSchedulerTick();
};
