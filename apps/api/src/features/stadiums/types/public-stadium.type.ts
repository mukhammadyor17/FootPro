import { Stadium } from '../entities/stadium.entity';

/**
 * Публичное представление стадиона. Служебные поля модерации
 * (managerId, approvedById, approvedAt, status) наружу не отдаются.
 */
export interface PublicStadium {
  id: string;
  name: string;
  address: string;
  createdAt: Date;
}

export function toPublicStadium(stadium: Stadium): PublicStadium {
  return {
    id: stadium.id,
    name: stadium.name,
    address: stadium.address,
    createdAt: stadium.createdAt,
  };
}
