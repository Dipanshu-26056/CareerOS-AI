import mongoose, { type Document, Schema } from 'mongoose';

export type ReportCategory =
  | 'misleading_details'
  | 'expired_listing'
  | 'suspicious_external_link'
  | 'unpaid_undisclosed'
  | 'harassment_or_spam'
  | 'other';

export type ReportStatus = 'open' | 'investigating' | 'resolved_action_taken' | 'dismissed';

export interface IReport extends Document {
  _id: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  reporterId: mongoose.Types.ObjectId;
  category: ReportCategory;
  details: string;
  status: ReportStatus;
  reviewedBy?: mongoose.Types.ObjectId;
  resolutionNote?: string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    // Never exposed to employers in API responses
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    category: {
      type: String,
      enum: [
        'misleading_details',
        'expired_listing',
        'suspicious_external_link',
        'unpaid_undisclosed',
        'harassment_or_spam',
        'other'
      ],
      required: true
    },
    details: { type: String, required: true, trim: true, minlength: 10, maxlength: 1500 },
    status: {
      type: String,
      enum: ['open', 'investigating', 'resolved_action_taken', 'dismissed'],
      default: 'open',
      index: true
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolutionNote: { type: String, trim: true, maxlength: 800 },
    reviewedAt: { type: Date }
  },
  { timestamps: true }
);

export const Report = mongoose.model<IReport>('Report', reportSchema);
