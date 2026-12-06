import mongoose, { type Document, Schema } from 'mongoose';

export type SkillSourceType = 'platform_assessment' | 'company_assessment' | 'self_reported';

export interface ISkillRecord extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  skill: string;
  category: 'general_dsa' | 'company_procedure' | 'self_reported';
  sourceType: SkillSourceType;
  score?: number;
  maxScore?: number;
  percentage?: number;
  evidenceId?: mongoose.Types.ObjectId;
  assessmentId?: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  assessmentVersion?: string;
  achievedAt: Date;
  visibility: 'private' | 'shared';
  validityNote: string;
}

const skillRecordSchema = new Schema<ISkillRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    skill: { type: String, required: true, trim: true, maxlength: 100 },
    category: {
      type: String,
      enum: ['general_dsa', 'company_procedure', 'self_reported'],
      required: true
    },
    sourceType: {
      type: String,
      enum: ['platform_assessment', 'company_assessment', 'self_reported'],
      required: true
    },
    score: { type: Number },
    maxScore: { type: Number },
    percentage: { type: Number },
    evidenceId: { type: Schema.Types.ObjectId, ref: 'AssessmentAttempt' },
    assessmentId: { type: Schema.Types.ObjectId, ref: 'Assessment' },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    assessmentVersion: { type: String, maxlength: 30 },
    achievedAt: { type: Date, default: Date.now },
    visibility: { type: String, enum: ['private', 'shared'], default: 'private' },
    validityNote: {
      type: String,
      default: 'Valid for current assessment version; candidate-controlled record.'
    }
  },
  { timestamps: true }
);

skillRecordSchema.index({ userId: 1, evidenceId: 1, skill: 1 });

export const SkillRecord = mongoose.model<ISkillRecord>('SkillRecord', skillRecordSchema);
