import mongoose, { type Document, Schema } from 'mongoose';

export interface IRubricScores {
  correctness: number;
  reasoning: number;
  clarity: number;
  technicalKnowledge: number;
}

export interface IInterviewTurn {
  turnNumber: number;
  question: string;
  topic: string;
  candidateAnswer?: string;
  rubricScores?: IRubricScores;
  evidenceQuote?: string;
  feedback?: string;
  nextSteps?: string[];
  answeredAt?: Date;
}

export interface IInterviewSession extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  roleTitle: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  roleContext: string;
  status: 'active' | 'completed';
  maxTurns: number;
  turns: IInterviewTurn[];
  overallFeedback?: string;
  promptVersion: string;
  modelVersion: string;
  createdAt: Date;
  updatedAt: Date;
}

const rubricScoresSchema = new Schema<IRubricScores>(
  {
    correctness: { type: Number, min: 1, max: 5, required: true },
    reasoning: { type: Number, min: 1, max: 5, required: true },
    clarity: { type: Number, min: 1, max: 5, required: true },
    technicalKnowledge: { type: Number, min: 1, max: 5, required: true }
  },
  { _id: false }
);

const turnSchema = new Schema<IInterviewTurn>(
  {
    turnNumber: { type: Number, required: true },
    question: { type: String, required: true, maxlength: 1500 },
    topic: { type: String, required: true, maxlength: 120 },
    candidateAnswer: { type: String, maxlength: 5000 },
    rubricScores: { type: rubricScoresSchema, default: undefined },
    evidenceQuote: { type: String, maxlength: 600 },
    feedback: { type: String, maxlength: 1500 },
    nextSteps: { type: [String], default: [] },
    answeredAt: { type: Date }
  },
  { _id: false }
);

const interviewSessionSchema = new Schema<IInterviewSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job' },
    roleTitle: { type: String, required: true, trim: true, maxlength: 160 },
    difficulty: {
      type: String,
      enum: ['foundational', 'intermediate', 'advanced'],
      default: 'intermediate'
    },
    roleContext: { type: String, required: true, trim: true, maxlength: 4000 },
    status: { type: String, enum: ['active', 'completed'], default: 'active' },
    maxTurns: { type: Number, default: 4, min: 2, max: 8 },
    turns: { type: [turnSchema], default: [] },
    overallFeedback: { type: String, maxlength: 2000 },
    promptVersion: { type: String, required: true },
    modelVersion: { type: String, required: true }
  },
  { timestamps: true }
);

export const InterviewSession = mongoose.model<IInterviewSession>(
  'InterviewSession',
  interviewSessionSchema
);
