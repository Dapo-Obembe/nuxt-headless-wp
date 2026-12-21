<script setup lang="ts">
definePageMeta({ middleware: 'guest' })
useSeoMeta({ title: 'Confirm email', robots: 'noindex' })

const route = useRoute()
const state = ref<'checking' | 'done' | 'failed'>('checking')
const message = ref('')
const { pending, error, run } = useSubmit()
const email = ref('')
const resent = ref(false)

onMounted(async () => {
  const uid = Number(route.query.uid)
  const token = String(route.query.token ?? '')
  await navigateTo('/verify-email', { replace: true }) // keep the token out of history and Referer headers

  const res = await $fetch<{ message: string }>('/api/auth/verify-email', { method: 'POST', body: { uid, token } }).catch(() => null)
  state.value = res ? 'done' : 'failed'
  message.value = res?.message ?? 'This link is invalid or has expired.'
})

async function resend() {
  const res = await run(() => $fetch('/api/auth/resend-verification', { method: 'POST', body: { email: email.value } }))
  if (res) resent.value = true
}
</script>

<template>
  <AuthCard title="Confirm your email">
    <p v-if="state === 'checking'" role="status">Checking your link…</p>
    <div v-else-if="state === 'done'" role="status" class="space-y-4">
      <p class="text-lg font-semibold">{{ message }}</p>
      <NuxtLink to="/login" class="btn-primary">Sign in</NuxtLink>
    </div>
    <div v-else class="space-y-5">
      <p class="field-error" role="alert">{{ message }}</p>
      <p v-if="resent" role="status">If that account needs confirming, a new link is on its way.</p>
      <form v-else class="space-y-4" @submit.prevent="resend">
        <FormField v-model="email" label="Email" name="email" type="email" autocomplete="username" />
        <p v-if="error" class="field-error" role="alert">{{ error }}</p>
        <button class="btn-primary" :disabled="pending">Send a new link</button>
      </form>
    </div>
  </AuthCard>
</template>
