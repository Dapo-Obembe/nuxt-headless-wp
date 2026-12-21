import type { FetchError } from 'ofetch'

interface ErrorBody {
  statusMessage?: string
  data?: { code?: string; fieldErrors?: Record<string, string[]> }
}

/** Shared pending / error / field-error state for every form. */
export function useSubmit() {
  const pending = ref(false)
  const error = ref('')
  const code = ref('')
  const fieldErrors = ref<Record<string, string[] | undefined>>({})

  async function run<T>(fn: () => Promise<T>): Promise<T | undefined> {
    pending.value = true
    error.value = ''
    code.value = ''
    fieldErrors.value = {}
    try {
      return await fn()
    } catch (e) {
      const body = ((e as FetchError<ErrorBody>).data ?? {}) as ErrorBody
      fieldErrors.value = body.data?.fieldErrors ?? {}
      code.value = body.data?.code ?? ''
      if (!Object.keys(fieldErrors.value).length) error.value = body.statusMessage || 'Something went wrong. Try again.'
    } finally {
      pending.value = false
    }
  }

  return { pending, error, code, fieldErrors, run }
}
