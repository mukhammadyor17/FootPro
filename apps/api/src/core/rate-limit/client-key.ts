import { isIPv6 } from 'node:net';

/**
 * Ключ клиента для лимита. IPv4 — адрес целиком; IPv6 — сеть /64: провайдер выдаёт её
 * абоненту целиком, и по полному адресу лимит обходился бы сменой последних цифр.
 */
export function clientKey(ip: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) {
    return mapped[1];
  }
  const address = ip.split('%')[0];
  if (!isIPv6(address)) {
    return ip;
  }

  const [head, tail] = address.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups =
    tail === undefined
      ? left
      : [
          ...left,
          ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill(
            '0',
          ),
          ...right,
        ];
  const network = groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16));
  return `${network.join(':')}::/64`;
}
