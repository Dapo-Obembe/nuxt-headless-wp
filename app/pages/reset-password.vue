<script setup lang="ts">
import { fieldErrorsOf, resetPasswordSchema } from '#shared/schemas/auth'

definePageMeta({ middleware: 'guest' })
useSeoMeta({ title: 'Choose a new password', robots: 'noindex' })

const route = useRoute()
const { pending, error, fieldErrors, run } = useSubmit()
const link = { login: String(route.query.login ?? ''), key: String(route.query.key ?? '') }
const password = ref('')
const message = ref('')

onMounted(() => navigateTo('/reset-password', { replace: true })) // drop the key from the address bar

async function submit() {
  const parsed = resetPasswordSchema.safeParse({ ...link, password: password.value })
  if (!parsed.success) {
    fieldErrors.value = fieldErrorsOf(parsed.error)
    return
  }
  const res = await run(() => $fetch<{ message: string }>('/api/auth/reset-password', { method: 'POST', body: parsed.data }))
  if (res) message.value = res.message
}
</script>

<template>
  <AuthCard title="Choose a new password" lead="You will be signed out everywhere else once it is saved.">
    <div v-if="message" role="status" class="space-y-4">
      <p class="text-lg font-semibold">{{ message }}</p>
      <NuxtLink to="/login" class="btn-primary">Sign in</NuxtLink>
    </div>
    <form v-else class="space-y-5" novalidate @submit.prevent="submit">
      <FormField
        v-model="password"
        label="New password"
        name="password"
        type="password"
        autocomplete="new-password"
        hint="12 or more characters."
        :error="fieldErrors.password?.[0] || fieldErrors.key?.[0] || fieldErrors.login?.[0]"
      />
      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <button class="btn-primary w-full" :disabled="pending">{{ pending ? 'Saving…' : 'Save password' }}</button>
    </form>
  </AuthCard>
</template>
