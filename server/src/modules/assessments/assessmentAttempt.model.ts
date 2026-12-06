import mongoose, { type Document, Schema } from 'mongoose';

export interface IAttemptAnswer {
  questionId: string;
  selectedOptionIndex?: number;
  submittedCode?: string;
}

export interface IQuestionResult {
  questionId: string;
  skillTag: string;
  earnedPoints: number;
  maxPoints: number;
  passed: boolean;
  feedback: string;
  testCaseResults?: Array<{
    label: string;
    passed: boolean;
    isHidden: boolean;
  }>;
}

export interface IAssessmentAttempt extends Document {
  _id: mongoose.Types.ObjectId;
  assessmentId: mongoose.Types.ObjectId;
  assessmentVersion: string;
  userId: mongoose.Types.ObjectId;
  status: 'in_progress' | 'submitted' | 'expired';
  startedAt: Date;
  expiresAt: Date;
  completedAt?: Date;
  answers: IAttemptAnswer[];
  questionResults: IQuestionResult[];
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
}

const answerSchema = new Schema<IAttemptAnswer>(
  {
    questionId: { type: String, required: true },
    selectedOptionIndex: { type: Number },
    submittedCode: { type: String, maxlength: 10000 }
  },
  { _id: false }
);

const questionResultSchema = new Schema<IQuestionResult>(
  {
    questionId: { type: String, required: true },
    skillTag: { type: String, required: true },
    earnedPoints: { type: Number, required: true },
    maxPoints: { type: Number, required: true },
    passed: { type: Boolean, required: true },
    feedback: { type: String, required: true },
    testCaseResults: {
      type: [
        {
          label: String,
          passed: Boolean,
          isHidden: Boolean
        }
      ],
      default: undefined
    }
  },
  { _id: false }
);

const attemptSchema = new Schema<IAssessmentAttempt>(
  {
    assessmentId: { type: Schema.Types.ObjectId, ref: 'Assessment', required: true, index: true },
    assessmentVersion: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'expired'],
      default: 'in_progress',
      index: true
    },
    startedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
    completedAt: { type: Date },
    answers: { type: [answerSchema], default: [] },
    questionResults: { type: [questionResultSchema], default: [] },
    score: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    passed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

attemptSchema.index({ userId: 1, assessmentId: 1, createdAt: -1 });

export const AssessmentAttempt = mongoose.model<IAssessmentAttempt>(
  'AssessmentAttempt',
  attemptSchema
);
