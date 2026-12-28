/** Read both Nest's nested exception response and a plain API error. */
export function errorMessage(body: unknown, status: number): string {
  let value = body;
  for (let depth = 0; depth < 3; depth++) {
    if (typeof value === 'string' && value.trim()) return value;
    if (Array.isArray(value)) {
      const messages = value.filter((item): item is string => typeof item === 'string' && !!item.trim());
      if (messages.length) return messages.join(' ');
      break;
    }
    if (!value || typeof value !== 'object' || !('message' in value)) break;
    value = (value as { message: unknown }).message;
  }
  return `The request failed (${status}).`;
}
