import mongoose, { type Document, Schema } from 'mongoose';

export type UserRole = 'candidate' | 'employer' | 'admin';

export interface IEducation {
  institution?: string;
  degree?: string;
  fieldOfStudy?: string;
  graduationYear?: number;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  skills: string[];
  interests: string[];
  education?: IEducation;
  bio?: string;
  resumeLink?: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const educationSchema = new Schema<IEducation>(
  {
    institution: { type: String, trim: true, maxlength: 160 },
    degree: { type: String, trim: true, maxlength: 120 },
    fieldOfStudy: { type: String, trim: true, maxlength: 120 },
    graduationYear: { type: Number, min: 1990, max: 2035 }
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 160
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['candidate', 'employer', 'admin'],
      required: true,
      default: 'candidate'
    },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    education: { type: educationSchema, default: undefined },
    bio: { type: String, trim: true, maxlength: 800 },
    resumeLink: { type: String, trim: true, maxlength: 500 },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });

export const User = mongoose.model<IUser>('User', userSchema);
