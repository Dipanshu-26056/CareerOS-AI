import mongoose, { type Document, Schema } from 'mongoose';

export type CompanyReviewStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'more_info_requested'
  | 'identity_reviewed'
  | 'company_details_reviewed'
  | 'rejected'
  | 'revoked';

export interface ICompany extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  domain: string;
  website: string;
  contactEmail: string;
  industry: string;
  size: string;
  location: string;
  description: string;
  ownerUserId: mongoose.Types.ObjectId;
  reviewStatus: CompanyReviewStatus;
  evidenceSummary?: string;
  evidenceLinks: string[];
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  reviewNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const companySchema = new Schema<ICompany>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    domain: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    website: { type: String, required: true, trim: true, maxlength: 300 },
    contactEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    industry: { type: String, required: true, trim: true, maxlength: 80 },
    size: { type: String, required: true, trim: true, maxlength: 40 },
    location: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    ownerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reviewStatus: {
      type: String,
      enum: [
        'draft',
        'submitted',
        'under_review',
        'more_info_requested',
        'identity_reviewed',
        'company_details_reviewed',
        'rejected',
        'revoked'
      ],
      default: 'draft',
      index: true
    },
    evidenceSummary: { type: String, trim: true, maxlength: 1500 },
    evidenceLinks: { type: [String], default: [] },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    reviewNote: { type: String, trim: true, maxlength: 800 }
  },
  { timestamps: true }
);

companySchema.index({ reviewStatus: 1, updatedAt: -1 });

export const Company = mongoose.model<ICompany>('Company', companySchema);
