import mongoose, { type Document, Schema } from 'mongoose';

export type JobStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'reconfirmation_due'
  | 'closed'
  | 'rejected'
  | 'expired';

export type JobCategory =
  | 'software_engineering'
  | 'data_science'
  | 'product'
  | 'design'
  | 'devops'
  | 'other';

export interface IHiringStep {
  stepOrder: number;
  title: string;
  description: string;
}

export interface IJob extends Document {
  _id: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  createdByUserId: mongoose.Types.ObjectId;
  title: string;
  category: JobCategory;
  description: string;
  skills: string[];
  location: string;
  workMode: 'remote' | 'hybrid' | 'onsite';
  stipend: {
    amount: number;
    currency: string;
    period: 'month' | 'week' | 'lump_sum';
    disclosed: boolean;
  };
  durationWeeks: number;
  deadline: Date;
  applicationDestination: 'platform' | 'external_company_domain' | 'external_ats';
  externalApplyUrl?: string;
  status: JobStatus;
  confirmedAt?: Date;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  reviewNote?: string;
  requiredAssessmentId?: mongoose.Types.ObjectId;
  hiringProcedureSteps: IHiringStep[];
  createdAt: Date;
  updatedAt: Date;
}

const hiringStepSchema = new Schema<IHiringStep>(
  {
    stepOrder: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 400 }
  },
  { _id: false }
);

const jobSchema = new Schema<IJob>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
    category: {
      type: String,
      enum: ['software_engineering', 'data_science', 'product', 'design', 'devops', 'other'],
      default: 'software_engineering',
      index: true
    },
    description: { type: String, required: true, trim: true, minlength: 30, maxlength: 8000 },
    skills: { type: [String], default: [], index: true },
    location: { type: String, required: true, trim: true, maxlength: 120 },
    workMode: { type: String, enum: ['remote', 'hybrid', 'onsite'], default: 'hybrid' },
    stipend: {
      amount: { type: Number, min: 0, default: 0 },
      currency: { type: String, default: 'INR', maxlength: 10 },
      period: { type: String, enum: ['month', 'week', 'lump_sum'], default: 'month' },
      disclosed: { type: Boolean, default: true }
    },
    durationWeeks: { type: Number, min: 2, max: 52, default: 12 },
    deadline: { type: Date, required: true, index: true },
    applicationDestination: {
      type: String,
      enum: ['platform', 'external_company_domain', 'external_ats'],
      default: 'platform'
    },
    externalApplyUrl: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: [
        'draft',
        'pending_review',
        'approved',
        'reconfirmation_due',
        'closed',
        'rejected',
        'expired'
      ],
      default: 'pending_review',
      index: true
    },
    confirmedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    reviewNote: { type: String, trim: true, maxlength: 800 },
    requiredAssessmentId: { type: Schema.Types.ObjectId, ref: 'Assessment' },
    hiringProcedureSteps: { type: [hiringStepSchema], default: [] }
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, deadline: 1, createdAt: -1 });
jobSchema.index({ title: 'text', description: 'text', skills: 'text' });

export const Job = mongoose.model<IJob>('Job', jobSchema);
