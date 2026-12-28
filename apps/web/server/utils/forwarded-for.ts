/** X-Forwarded-For с адресом того, кто подключился к нам, в конце списка. */
export function appendForwardedFor(
  incoming: string | undefined,
  remoteAddress: string | undefined
): string | undefined {
  return [incoming, remoteAddress].filter(Boolean).join(', ') || undefined;
}
