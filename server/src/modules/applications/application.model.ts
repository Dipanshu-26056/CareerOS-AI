import mongoose, { type Document, Schema } from 'mongoose';

export type ApplicationStatus =
  | 'applied'
  | 'viewed'
  | 'shortlisted'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn';

export interface IStatusHistoryEntry {
  status: ApplicationStatus;
  changedByUserId: mongoose.Types.ObjectId;
  changedByRole: string;
  note?: string;
  changedAt: Date;
}

export interface IApplication extends Document {
  _id: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  status: ApplicationStatus;
  coverNote?: string;
  resumeLinkSnapshot?: string;
  sharedPassportToken?: string;
  statusHistory: IStatusHistoryEntry[];
  appliedAt: Date;
  updatedAt: Date;
}

const statusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: {
      type: String,
      enum: ['applied', 'viewed', 'shortlisted', 'interview', 'offer', 'rejected', 'withdrawn'],
      required: true
    },
    changedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    changedByRole: { type: String, required: true },
    note: { type: String, trim: true, maxlength: 500 },
    changedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const applicationSchema = new Schema<IApplication>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
    candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    status: {
      type: String,
      enum: ['applied', 'viewed', 'shortlisted', 'interview', 'offer', 'rejected', 'withdrawn'],
      default: 'applied',
      index: true
    },
    coverNote: { type: String, trim: true, maxlength: 1500 },
    resumeLinkSnapshot: { type: String, trim: true, maxlength: 500 },
    sharedPassportToken: { type: String, trim: true, maxlength: 120 },
    statusHistory: { type: [statusHistorySchema], default: [] },
    appliedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Prevent duplicate applications by the same candidate to the same job
applicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });

export const Application = mongoose.model<IApplication>('Application', applicationSchema);
