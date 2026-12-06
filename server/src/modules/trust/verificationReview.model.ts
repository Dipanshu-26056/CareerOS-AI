import mongoose, { type Document, Schema } from 'mongoose';

export type ReviewDecisionStatus =
  | 'submitted'
  | 'under_review'
  | 'more_info_requested'
  | 'identity_reviewed'
  | 'company_details_reviewed'
  | 'approved'
  | 'rejected'
  | 'revoked';

export interface IVerificationReview extends Document {
  _id: mongoose.Types.ObjectId;
  targetType: 'company' | 'job';
  companyId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  evidenceType:
    | 'domain_check'
    | 'recruiter_authorization'
    | 'listing_details'
    | 'freshness_reconfirm'
    | 'appeal';
  submittedNotes?: string;
  status: ReviewDecisionStatus;
  reviewerId?: mongoose.Types.ObjectId;
  reason?: string;
  createdAt: Date;
}

const verificationReviewSchema = new Schema<IVerificationReview>(
  {
    targetType: { type: String, enum: ['company', 'job'], required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', index: true },
    evidenceType: {
      type: String,
      enum: [
        'domain_check',
        'recruiter_authorization',
        'listing_details',
        'freshness_reconfirm',
        'appeal'
      ],
      required: true
    },
    submittedNotes: { type: String, trim: true, maxlength: 1500 },
    status: {
      type: String,
      enum: [
        'submitted',
        'under_review',
        'more_info_requested',
        'identity_reviewed',
        'company_details_reviewed',
        'approved',
        'rejected',
        'revoked'
      ],
      required: true,
      default: 'submitted'
    },
    reviewerId: { type: Schema.Types.ObjectId, ref: 'User' },
    reason: { type: String, trim: true, maxlength: 800 }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

verificationReviewSchema.index({ createdAt: -1 });

export const VerificationReview = mongoose.model<IVerificationReview>(
  'VerificationReview',
  verificationReviewSchema
);
