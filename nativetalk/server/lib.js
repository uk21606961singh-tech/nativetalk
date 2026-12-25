export const roomId = (a, b) => [String(a), String(b)].sort().join(':');

export function validateSignup({ name, email, password, native, learning } = {}) {
  if (![name, email, password, native, learning].every((v) => typeof v === 'string' && v.trim()))
    return 'Fill in every field';
  if (password.length < 8) return 'Password needs at least 8 characters';
  if (native === learning) return 'Pick two different languages';
  return null;
}
