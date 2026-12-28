import { randomInt } from 'node:crypto';
import * as bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;
// Без похожих символов (0/O, 1/l/I): пароль диктуют по телефону.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TEMPORARY_LENGTH = 12;

export const hashPassword = (password: string): Promise<string> =>
  bcrypt.hash(password, SALT_ROUNDS);

export const generateTemporaryPassword = (): string =>
  Array.from(
    { length: TEMPORARY_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join('');
