import { createHmac, timingSafeEqual } from 'node:crypto'

export default defineEventHandler(async (event) => {
    const raw = (await readRawBody(event)) ?? ''
    const sig = Buffer.from(getRequestHeader(event, 'x-paystack-signature') ?? '')
    const expected = Buffer.from(createHmac('sha512', useRuntimeConfig(event).paystackSecret).update(raw).digest('hex'))
    if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) throw createError({ statusCode: 401 })

    const body = JSON.parse(raw) as { event?: string; data?: { reference?: string } }
    if (body.event === 'charge.success') await confirmPayment(event, String(body.data?.reference ?? ''))
    return { ok: true }
})