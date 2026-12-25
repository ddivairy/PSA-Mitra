export async function renewSessionAfterPasswordChange(sessionClient, email, newPassword) {
  try {
    const { data, error } = await sessionClient.auth.signInWithPassword({ email, password: newPassword });
    return !error && Boolean(data?.session);
  } catch {
    return false;
  }
}
