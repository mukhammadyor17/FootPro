import type {
  AuthUser,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
} from '@footpro/shared';

/** Кто вошёл. Сам токен — в httpOnly-cookie, фронт его не видит и не хранит. */
export const useAuthStore = defineStore('auth', () => {
  const api = useApi();
  const user = ref<AuthUser | null>(null);
  const loaded = ref(false);

  /** Восстанавливает сессию по cookie; повторный вызов запрос не делает. */
  async function load() {
    if (loaded.value) return;
    try {
      user.value = await api<AuthUser>('/auth/me');
    } catch (e) {
      // Сбой связи — не выход: пробрасываем, чтобы не отправлять на страницу входа.
      if (errorStatus(e) !== 401) throw e;
      user.value = null;
    }
    loaded.value = true;
  }

  async function login(body: LoginRequest) {
    await api('/auth/login', { method: 'POST', body });
    reset();
    await load();
  }

  async function register(body: RegisterRequest) {
    await api('/auth/register', { method: 'POST', body });
    await login({ email: body.email, password: body.password });
  }

  async function changePassword(body: ChangePasswordRequest) {
    await api('/auth/password', { method: 'POST', body });
    reset();
    await load();
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    reset();
  }

  /** Данные кабинета в кэше принадлежат прежнему пользователю — чистим вместе с ним. */
  function reset() {
    user.value = null;
    loaded.value = false;
    clearNuxtData((key) => key.startsWith('cabinet:'));
  }

  return { user, load, login, register, changePassword, logout, reset };
});
