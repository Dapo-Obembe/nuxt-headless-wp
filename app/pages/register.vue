<script setup lang="ts">
import { fieldErrorsOf, registerSchema } from '#shared/schemas/auth'

definePageMeta({ middleware: 'guest' })
useSeoMeta({ title: 'Create account', robots: 'noindex' })

const { pending, error, fieldErrors, run } = useSubmit()
const form = reactive({ displayName: '', email: '', password: '' })
const message = ref('')

async function submit() {
  const parsed = registerSchema.safeParse(form)
  if (!parsed.success) {
    fieldErrors.value = fieldErrorsOf(parsed.error)
    return
  }
  const res = await run(() => $fetch<{ message: string }>('/api/auth/register', { method: 'POST', body: parsed.data }))
  if (res) message.value = res.message
}
</script>

<template>
  <AuthCard title="Create your account" lead="You will show up as a member in WordPress, with the access that role carries.">
    <div v-if="message" role="status" class="space-y-4">
      <p class="text-lg font-semibold">{{ message }}</p>
      <NuxtLink to="/login" class="btn-primary">Go to sign in</NuxtLink>
    </div>
    <form v-else class="space-y-5" novalidate @submit.prevent="submit">
      <FormField v-model="form.displayName" label="Name" name="name" autocomplete="name" :error="fieldErrors.displayName?.[0]" />
      <FormField v-model="form.email" label="Email" name="email" type="email" autocomplete="username" :error="fieldErrors.email?.[0]" />
      <FormField
        v-model="form.password"
        label="Password"
        name="password"
        type="password"
        autocomplete="new-password"
        hint="12 or more characters. A few unrelated words works well."
        :error="fieldErrors.password?.[0]"
      />
      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <button class="btn-primary w-full" :disabled="pending">{{ pending ? 'Creating account…' : 'Create account' }}</button>
    </form>
    <template #below>Already registered? <NuxtLink to="/login" class="link">Sign in</NuxtLink></template>
  </AuthCard>
</template>
