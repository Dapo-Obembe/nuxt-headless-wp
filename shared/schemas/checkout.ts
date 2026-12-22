import { z } from 'zod'

export const checkoutSchema = z.strictObject({
    billing: z.strictObject({
        firstName: z.string().trim().min(2).max(100),
        lastName: z.string().trim().min(2).max(100),
        address1: z.string().trim().min(5).max(200),
        address2: z.string().trim().max(200).optional(),
        city: z.string().trim().min(2).max(100),
        state: z.string().trim().min(2).max(100),
        postcode: z.string().trim().max(20).optional(),
        country: z.string().length(2),
        email: z.string().email(),
        phone: z.string().min(7).max(25),
    }),
})