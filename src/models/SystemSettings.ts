import mongoose from 'mongoose';

interface ISystemSettings {
  siteName: string;
  siteDescription: string;
  adminEmail: string;
  maxFileSize: number;
  enableNotifications: boolean;
  backupFrequency: string;
  sessionTimeout: number;
  enableLoginAuth: boolean;
  enableBackendUserAuth: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const systemSettingsSchema = new mongoose.Schema<ISystemSettings>({
  siteName: {
    type: String,
    required: true,
    default: '商户评估系统'
  },
  siteDescription: {
    type: String,
    required: true,
    default: '专业的商户评估管理平台'
  },
  adminEmail: {
    type: String,
    required: true,
    default: 'admin@example.com'
  },
  maxFileSize: {
    type: Number,
    required: true,
    default: 10
  },
  enableNotifications: {
    type: Boolean,
    required: true,
    default: true
  },
  backupFrequency: {
    type: String,
    required: true,
    enum: ['daily', 'weekly', 'monthly'],
    default: 'daily'
  },
  sessionTimeout: {
    type: Number,
    required: true,
    default: 30
  },
  enableLoginAuth: {
    type: Boolean,
    required: true,
    default: false
  },
  enableBackendUserAuth: {
    type: Boolean,
    required: true,
    default: false
  }
}, {
  timestamps: true
});

const SystemSettings = mongoose.models.SystemSettings || mongoose.model<ISystemSettings>('SystemSettings', systemSettingsSchema);

export default SystemSettings;
export type { ISystemSettings };