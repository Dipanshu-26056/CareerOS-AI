import mongoose, { type Document, Schema } from 'mongoose';

export type AssessmentType = 'general_dsa' | 'company_procedure';
export type QuestionKind = 'mcq' | 'code_debug_mcq' | 'code_task';

export interface ICodeTestCase {
  label: string;
  inputSummary: string;
  expectedOutput: string;
  requiredPatterns: string[];
  forbiddenPatterns: string[];
  isHidden: boolean;
}

export interface IAssessmentQuestion {
  questionId: string;
  kind: QuestionKind;
  prompt: string;
  codeSnippet?: string;
  language?: 'typescript' | 'javascript' | 'python' | 'cpp' | 'pseudocode';
  options: string[];
  correctOptionIndex?: number;
  starterCode?: string;
  testCases: ICodeTestCase[];
  explanation: string;
  points: number;
  skillTag: string;
}

export interface IAssessment extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  description: string;
  topic: string;
  assessmentType: AssessmentType;
  companyId?: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  createdByUserId: mongoose.Types.ObjectId;
  procedureContext?: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  version: string;
  durationMinutes: number;
  passingPercentage: number;
  published: boolean;
  questions: IAssessmentQuestion[];
  createdAt: Date;
  updatedAt: Date;
}

const codeTestCaseSchema = new Schema<ICodeTestCase>(
  {
    label: { type: String, required: true, trim: true, maxlength: 120 },
    inputSummary: { type: String, required: true, trim: true, maxlength: 300 },
    expectedOutput: { type: String, required: true, trim: true, maxlength: 300 },
    requiredPatterns: { type: [String], default: [] },
    forbiddenPatterns: { type: [String], default: [] },
    isHidden: { type: Boolean, default: false }
  },
  { _id: false }
);

const questionSchema = new Schema<IAssessmentQuestion>(
  {
    questionId: { type: String, required: true, trim: true },
    kind: { type: String, enum: ['mcq', 'code_debug_mcq', 'code_task'], required: true },
    prompt: { type: String, required: true, trim: true, maxlength: 2000 },
    codeSnippet: { type: String, maxlength: 6000 },
    language: {
      type: String,
      enum: ['typescript', 'javascript', 'python', 'cpp', 'pseudocode'],
      default: 'typescript'
    },
    options: { type: [String], default: [] },
    correctOptionIndex: { type: Number, min: 0 },
    starterCode: { type: String, maxlength: 6000 },
    testCases: { type: [codeTestCaseSchema], default: [] },
    explanation: { type: String, required: true, trim: true, maxlength: 1500 },
    points: { type: Number, required: true, min: 1, max: 100, default: 10 },
    skillTag: { type: String, required: true, trim: true, maxlength: 80 }
  },
  { _id: false }
);

const assessmentSchema = new Schema<IAssessment>(
  {
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 160 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    topic: { type: String, required: true, trim: true, maxlength: 100 },
    assessmentType: {
      type: String,
      enum: ['general_dsa', 'company_procedure'],
      required: true,
      index: true
    },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', index: true },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    procedureContext: { type: String, trim: true, maxlength: 1500 },
    difficulty: {
      type: String,
      enum: ['foundational', 'intermediate', 'advanced'],
      default: 'intermediate'
    },
    version: { type: String, required: true, default: '1.0.0', maxlength: 20 },
    durationMinutes: { type: Number, required: true, min: 5, max: 180, default: 30 },
    passingPercentage: { type: Number, required: true, min: 30, max: 100, default: 60 },
    published: { type: Boolean, default: true, index: true },
    questions: { type: [questionSchema], required: true }
  },
  { timestamps: true }
);

assessmentSchema.index({ slug: 1, version: 1 }, { unique: true });

export const Assessment = mongoose.model<IAssessment>('Assessment', assessmentSchema);
