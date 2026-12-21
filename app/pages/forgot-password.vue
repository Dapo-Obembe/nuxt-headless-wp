<script setup lang="ts">
definePageMeta({ middleware: 'guest' })
useSeoMeta({ title: 'Reset password', robots: 'noindex' })

const { pending, error, run } = useSubmit()
const email = ref('')
const message = ref('')

async function submit() {
  const res = await run(() => $fetch<{ message: string }>('/api/auth/forgot-password', { method: 'POST', body: { email: email.value } }))
  if (res) message.value = res.message
}
</script>

<template>
  <AuthCard title="Reset your password" lead="Enter your email and we will send a link if there is an account for it.">
    <p v-if="message" role="status" class="text-lg font-semibold">{{ message }}</p>
    <form v-else class="space-y-5" @submit.prevent="submit">
      <FormField v-model="email" label="Email" name="email" type="email" autocomplete="username" />
      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <button class="btn-primary w-full" :disabled="pending">{{ pending ? 'Sending…' : 'Send reset link' }}</button>
    </form>
    <template #below><NuxtLink to="/login" class="link">Back to sign in</NuxtLink></template>
  </AuthCard>
</template>
