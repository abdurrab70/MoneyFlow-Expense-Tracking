export function toSafeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role || 'user',
    avatar: user.avatar || '',
    currency: user.currency,
    theme: user.theme,
    authProvider: user.googleId ? 'google' : 'password',
    createdAt: user.createdAt,
  };
}
