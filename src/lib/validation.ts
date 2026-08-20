import { z } from 'zod';

export const participantSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Participant name is required'),
  age: z.number().min(1, 'Age must be at least 1').max(100, 'Invalid age'),
  gender: z.enum(['male', 'female', 'other']),
  weight: z.number().min(1, 'Weight must be at least 1 kg').max(300, 'Invalid weight'),
  dressColor: z.string().min(1, 'Dress color is required'),
  duration: z.union([z.literal(30), z.literal(60)]),
  wristColor: z.string(),
});

export const waiverFormSchema = z.object({
  guardianName: z.string().min(1, 'Contact name is required'),
  mobileNumber: z.string().regex(/^[0-9]{10,15}$/, 'Invalid mobile number'),
  accompaniedByType: z.enum(['parent', 'guardian', 'individual_group']),
  participants: z.array(participantSchema).min(1),
  signature: z.string().min(1, 'Signature is required'),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms and conditions' }),
  }),
});

// Sanitize string for Excel export to prevent formula injection
export const sanitizeForExcel = (value: string): string => {
  if (typeof value !== 'string') return String(value);
  // If string starts with =, +, -, @, prefix with a single quote
  if (/^[=+\-@]/.test(value)) {
    return `'${value}`;
  }
  return value;
};
