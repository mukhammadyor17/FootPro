import { Transform } from 'class-transformer';

/** Убирает пробелы по краям до проверки длины. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
