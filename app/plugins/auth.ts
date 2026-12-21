export default defineNuxtPlugin(async () => {
  const { refresh, ready, user } = useAuth()
  if (!ready.value) await refresh()

  // Pick up role changes made in wp-admin (or a revoked session) when the tab regains focus.
  if (import.meta.client) {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && user.value) refresh()
    })
  }
})
