import { z } from 'zod'
import { createPostSchema } from './auth'

export const updatePostSchema = z.strictObject({
  id: z.number().int().positive(),
  title: createPostSchema.shape.title.optional(),
  content: z.string().trim().max(50_000).optional(),
})

export const postIdSchema = z.strictObject({ id: z.number().int().positive() })
