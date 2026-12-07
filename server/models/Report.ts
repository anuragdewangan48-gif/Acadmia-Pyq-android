import mongoose, { Document, Schema, Model } from 'mongoose';

export type ReportReason =
  | 'Broken Link'
  | 'Wrong Subject / Semester'
  | 'Duplicate'
  | 'Low Quality / Unreadable'
  | 'Other';

export const REPORT_REASONS: ReportReason[] = [
  'Broken Link',
  'Wrong Subject / Semester',
  'Duplicate',
  'Low Quality / Unreadable',
  'Other',
];

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface IReport extends Document {
  resourceId: string;
  resourceTitle?: string;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ReportSchema = new Schema<IReport>(
  {
    resourceId: {
      type: String,
      required: [true, 'Resource ID is required'],
      index: true,
    },
    resourceTitle: {
      type: String,
      trim: true,
      default: '',
    },
    reason: {
      type: String,
      required: [true, 'Report reason is required'],
      enum: {
        values: REPORT_REASONS,
        message: '{VALUE} is not a valid report reason.',
      },
    },
    details: {
      type: String,
      trim: true,
      maxlength: [500, 'Report details cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['open', 'resolved', 'dismissed'],
      default: 'open',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Report: Model<IReport> =
  mongoose.models.Report || mongoose.model<IReport>('Report', ReportSchema);
