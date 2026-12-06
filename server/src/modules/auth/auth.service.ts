import bcrypt from 'bcryptjs';
import { User, type IUser } from '../users/user.model.js';
import { AppError } from '../../utils/AppError.js';
import { signAuthToken } from '../../middleware/auth.js';

export function serializeSafeUser(user: Pick<IUser, '_id' | 'name' | 'email' | 'role' | 'skills' | 'interests' | 'education' | 'bio' | 'resumeLink' | 'createdAt'>) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    skills: user.skills || [],
    interests: user.interests || [],
    education: user.education || null,
    bio: user.bio || '',
    resumeLink: user.resumeLink || '',
    createdAt: user.createdAt
  };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role: 'candidate' | 'employer';
}) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const created = await User.create({
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: input.role
  });

  const token = signAuthToken({ userId: created._id.toString(), role: created.role });
  return {
    user: serializeSafeUser(created),
    token
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail, isDeleted: false }).select(
    '+passwordHash'
  );

  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const token = signAuthToken({ userId: user._id.toString(), role: user.role });
  return {
    user: serializeSafeUser(user),
    token
  };
}
