import { ActivityLog } from '../models/ActivityLog';

interface ILogActivityParams {
  user: string;
  action: string;
  targetModel?: string;
  targetId?: string;
  details: string;
  ip?: string;
}

export const logActivity = async (params: ILogActivityParams): Promise<void> => {
  try {
    await ActivityLog.create({
      user: params.user,
      action: params.action,
      targetModel: params.targetModel,
      targetId: params.targetId,
      details: params.details,
      ip: params.ip || '127.0.0.1'
    });
    console.log(`Activity Logged: [${params.action}] - ${params.details}`);
  } catch (error) {
    console.error('Failed to save log activity:', error);
  }
};
