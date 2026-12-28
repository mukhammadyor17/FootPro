import type { ManagerField, ManagerStadium } from '@footpro/shared';

/** Стадион менеджера; null — ещё не создан. */
export function useMyStadium() {
  const api = useApi();
  return useAsyncData('cabinet:stadium', async () => {
    try {
      return await api<ManagerStadium>('/stadiums/me');
    } catch (e) {
      if (errorStatus(e) === 404) return null;
      throw e;
    }
  });
}

/** Поля стадиона; пока стадиона нет — пустой список. */
export function useMyFields() {
  const api = useApi();
  return useAsyncData('cabinet:fields', async () => {
    try {
      return await api<ManagerField[]>('/fields');
    } catch (e) {
      if (errorStatus(e) === 404) return [];
      throw e;
    }
  });
}

/** Куда вернуться после входа: только внутрь кабинета, чужие адреса игнорируем. */
export function cabinetRedirect(next: unknown): string {
  return typeof next === 'string' && /^\/cabinet(?:[/?#]|$)/.test(next)
    ? next
    : '/cabinet';
}
