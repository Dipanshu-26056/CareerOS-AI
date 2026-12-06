import mongoose, { type Document, Schema } from 'mongoose';

export interface IPassportShareLink extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  token: string;
  label: string;
  includedRecordIds: mongoose.Types.ObjectId[];
  includeProfileSummary: boolean;
  expiresAt?: Date;
  revokedAt?: Date;
  accessCount: number;
  createdAt: Date;
}

const passportShareLinkSchema = new Schema<IPassportShareLink>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true, unique: true },
    label: { type: String, required: true, trim: true, maxlength: 120 },
    includedRecordIds: [{ type: Schema.Types.ObjectId, ref: 'SkillRecord' }],
    includeProfileSummary: { type: Boolean, default: true },
    expiresAt: { type: Date },
    revokedAt: { type: Date },
    accessCount: { type: Number, default: 0 }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const PassportShareLink = mongoose.model<IPassportShareLink>(
  'PassportShareLink',
  passportShareLinkSchema
);
