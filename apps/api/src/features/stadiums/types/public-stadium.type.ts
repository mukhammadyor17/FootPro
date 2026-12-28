import type { PublicStadium } from '@footpro/shared';
import { Stadium } from '../entities/stadium.entity';

/**
 * Публичное представление стадиона. Служебные поля модерации
 * (managerId, approvedById, approvedAt, status) наружу не отдаются.
 */
export function toPublicStadium(stadium: Stadium): PublicStadium {
  return {
    id: stadium.id,
    name: stadium.name,
    address: stadium.address,
    district: stadium.district,
    description: stadium.description,
    phone: stadium.phone,
    photoUrl: stadium.photoUrl,
  };
}
