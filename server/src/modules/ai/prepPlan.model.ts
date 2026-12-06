import mongoose, { type Document, Schema } from 'mongoose';

export interface IPrepTask {
  id: string;
  title: string;
  objective: string;
  reason: string;
  estimatedMinutes: number;
  sourcePhrase?: string;
  status: 'todo' | 'in_progress' | 'done' | 'dismissed';
  order: number;
}

export interface IPrepPlan extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  roleTitle: string;
  companyName?: string;
  roleSummary: string;
  requirements: Array<{
    name: string;
    importance: 'high' | 'medium' | 'low';
    evidenceInText?: string;
    status: 'assessed' | 'self_reported' | 'missing';
  }>;
  selfReportedSkills: string[];
  assessedSkills: string[];
  uncertainties: string[];
  tasks: IPrepTask[];
  promptVersion: string;
  modelVersion: string;
  isAiGenerated: boolean;
  generatedAt: Date;
}

const prepTaskSchema = new Schema<IPrepTask>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    objective: { type: String, required: true, trim: true, maxlength: 500 },
    reason: { type: String, required: true, trim: true, maxlength: 400 },
    estimatedMinutes: { type: Number, min: 5, max: 600, default: 45 },
    sourcePhrase: { type: String, trim: true, maxlength: 400 },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'done', 'dismissed'],
      default: 'todo'
    },
    order: { type: Number, required: true, default: 0 }
  },
  { _id: false }
);

const prepPlanSchema = new Schema<IPrepPlan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job' },
    roleTitle: { type: String, required: true, trim: true, maxlength: 160 },
    companyName: { type: String, trim: true, maxlength: 140 },
    roleSummary: { type: String, required: true, trim: true, maxlength: 1000 },
    requirements: {
      type: [
        {
          name: { type: String, required: true },
          importance: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
          evidenceInText: { type: String },
          status: {
            type: String,
            enum: ['assessed', 'self_reported', 'missing'],
            default: 'missing'
          }
        }
      ],
      default: []
    },
    selfReportedSkills: { type: [String], default: [] },
    assessedSkills: { type: [String], default: [] },
    uncertainties: { type: [String], default: [] },
    tasks: { type: [prepTaskSchema], default: [] },
    promptVersion: { type: String, required: true },
    modelVersion: { type: String, required: true },
    isAiGenerated: { type: Boolean, default: true },
    generatedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export const PrepPlan = mongoose.model<IPrepPlan>('PrepPlan', prepPlanSchema);
