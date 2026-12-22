import type { H3Event } from 'h3'

export function paystack<T>(event: H3Event, path: string, opts: { method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {}) {
    return $fetch<T>(`https://api.paystack.co${path}`, {
        method: opts.method ?? 'GET', body: opts.body, timeout: 10000, retry: 0, redirect: 'error',
        headers: { Authorization: `Bearer ${useRuntimeConfig(event).paystackSecret}` },
    }).catch((e) => {
        console.error('[paystack]', e?.response?.status, e?.data?.message)
        throw createError({ statusCode: 502, statusMessage: 'Payment service is unavailable.' })
    })
}

/** Verify with Paystack, then ask WordPress to mark the order paid. WordPress re-checks amount and reference. */
export async function confirmPayment(event: H3Event, reference: string): Promise<boolean> {
    const m = /^hl_(\d+)_[a-f0-9]{16}$/.exec(reference)
    if (!m) return false
    const v = await paystack<{ data: { status: string; amount: number; currency: string } }>(event, `/transaction/verify/${reference}`)
    if (v.data.status !== 'success') return false
    await wp(event, `/headless/v1/orders/${m[1]}/payment-confirm`, {
        method: 'POST', body: { reference, amountKobo: v.data.amount, currency: v.data.currency },
    })
    return true
}