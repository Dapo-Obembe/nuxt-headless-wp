import { z } from 'zod'

export default defineEventHandler(async (event) => {
    const { reference } = parseQuery(event, z.object({ reference: z.string().regex(/^hl_\d+_[a-f0-9]{16}$/) }))
    return { paid: await confirmPayment(event, reference) }
})