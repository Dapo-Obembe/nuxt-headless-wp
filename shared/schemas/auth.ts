import { z } from 'zod'

// Shared by the browser (instant feedback) and the server (the real check).
// strictObject rejects unknown keys, so a client can never smuggle in `role` etc.

const email = z.email().max(100).transform((v) => v.trim().toLowerCase())

// Length beats composition rules (NIST 800-63B). 128 cap stops oversized-input abuse.
const newPassword = z.string().min(12, 'Use at least 12 characters').max(128, 'Use 128 characters or fewer')

export const registerSchema = z.strictObject({
  email,
  displayName: z.string().trim().min(2, 'Enter your name').max(60),
  password: newPassword,
})

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, 'Enter your password').max(128),
})

export const emailOnlySchema = z.strictObject({ email })

export const verifyEmailSchema = z.strictObject({
  uid: z.number().int().positive(),
  token: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid link'),
})

export const resetPasswordSchema = z.strictObject({
  login: email,
  key: z.string().regex(/^[A-Za-z0-9]{20,64}$/, 'Invalid link'),
  password: newPassword,
})

export const createPostSchema = z.strictObject({
  title: z.string().trim().min(1, 'Add a title').max(200),
  content: z.string().trim().max(50_000).default(''),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>

export const fieldErrorsOf = (error: z.ZodError) => z.flattenError(error).fieldErrors
