<script setup lang="ts">
import { loginSchema } from '#shared/schemas/auth'

definePageMeta({ middleware: 'guest' })
useSeoMeta({ title: 'Sign in', robots: 'noindex' })

const route = useRoute()
const { login } = useAuth()
const { pending, error, code, fieldErrors, run } = useSubmit()
const form = reactive({ email: '', password: '' })
const resent = ref(false)

async function submit() {
  const parsed = loginSchema.safeParse(form)
  if (!parsed.success) {
    error.value = 'Enter your email and password.'
    return
  }
  const ok = await run(async () => {
    await login(parsed.data)
    return true
  })
  if (ok) await navigateTo(safeRedirect(route.query.next))
}

async function resend() {
  await $fetch('/api/auth/resend-verification', { method: 'POST', body: { email: form.email } }).catch(() => {})
  resent.value = true
}
</script>

<template>
  <AuthCard title="Sign in">
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <FormField v-model="form.email" label="Email" name="email" type="email" autocomplete="username" :error="fieldErrors.email?.[0]" />
      <FormField v-model="form.password" label="Password" name="password" type="password" autocomplete="current-password" :error="fieldErrors.password?.[0]" />

      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <p v-if="code === 'hl_email_unverified'" class="text-sm">
        <span v-if="resent">A new confirmation link is on its way.</span>
        <button v-else type="button" class="link" @click="resend">Send the confirmation email again</button>
      </p>

      <button class="btn-primary w-full" :disabled="pending">{{ pending ? 'Signing in…' : 'Sign in' }}</button>
    </form>
    <template #below>
      <NuxtLink to="/forgot-password" class="link">Forgot your password?</NuxtLink>
      <span class="mx-2">/</span>
      <NuxtLink to="/register" class="link">Create an account</NuxtLink>
    </template>
  </AuthCard>
</template>
