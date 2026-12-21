export default defineEventHandler(async (event) => {
  return { user: await getUser(event) }
})
