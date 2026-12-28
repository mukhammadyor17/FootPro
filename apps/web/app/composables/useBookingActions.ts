import type { ManagerBooking } from '@footpro/shared';

/** Подтвердить или отменить бронь в одно нажатие; список обновляется в любом исходе. */
export function useBookingActions(
  baseUrl: string,
  refresh: () => Promise<unknown>
) {
  const api = useApi();
  const toast = useToast();

  const busyId = ref<string | null>(null);
  async function act(booking: ManagerBooking, action: 'confirm' | 'cancel') {
    busyId.value = booking.id;
    try {
      await api(`${baseUrl}/${booking.id}/${action}`, { method: 'PATCH' });
      toast.add({
        title:
          action === 'confirm'
            ? `${booking.start} — бронь подтверждена`
            : `${booking.start} — слот снова свободен`,
        color: action === 'confirm' ? 'success' : 'neutral',
        icon: action === 'confirm' ? 'i-lucide-check' : 'i-lucide-ban',
      });
    } catch (e) {
      const changed = [400, 404, 409].includes(errorStatus(e) ?? 0);
      toast.add({
        title: changed ? 'Статус брони уже изменился' : 'Не получилось',
        description: changed
          ? 'Срок ответа вышел, или бронь уже обработали. Список обновлён.'
          : 'Проверьте связь и попробуйте ещё раз.',
        color: changed ? 'warning' : 'error',
        icon: changed ? 'i-lucide-timer-off' : 'i-lucide-circle-x',
      });
    } finally {
      await refresh();
      busyId.value = null;
    }
  }

  return { busyId, act };
}
