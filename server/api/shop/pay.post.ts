import { z } from 'zod'

const schema = z.strictObject({
    orderId: z.number().int().positive(),
    orderKey: z.string().regex(/^wc_order_[A-Za-z0-9]{8,40}$/).optional(), // guests prove ownership with this
})

export default defineEventHandler(async (event) => {
    const input = await parseBody(event, schema)
    const session = (await getUser(event)) ? await requireSessionCredentials(event) : undefined
    const intent = await wp<{ reference: string; amountKobo: number; currency: string; email: string }>(
        event, `/headless/v1/orders/${input.orderId}/payment-init`, { method: 'POST', body: { orderKey: input.orderKey }, session },
    )
    const res = await paystack<{ data: { authorization_url: string } }>(event, '/transaction/initialize', {
        method: 'POST',
        body: {
            email: intent.email, amount: intent.amountKobo, currency: intent.currency, reference: intent.reference,
            callback_url: `${useRuntimeConfig(event).public.siteUrl}/shop/payment-complete`,
        },
    })
    return { url: res.data.authorization_url } // the page redirects the browser here
})