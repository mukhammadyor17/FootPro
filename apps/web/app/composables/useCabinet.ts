import type { ManagerField, ManagerStadium, UserRole } from '@footpro/shared';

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

const HOME: Record<UserRole, string> = {
  stadium_manager: '/cabinet',
  super_admin: '/admin',
};

/** Раздел роли; next — только внутри него, чужие адреса игнорируем. */
export function homeFor(role: UserRole, next?: unknown): string {
  const home = HOME[role];
  if (typeof next !== 'string' || !next.startsWith(home)) return home;
  return ['', '/', '?', '#'].includes(next.charAt(home.length)) ? next : home;
}
