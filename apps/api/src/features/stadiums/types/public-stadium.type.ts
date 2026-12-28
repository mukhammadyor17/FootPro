import { Stadium } from '../entities/stadium.entity';
import { StadiumDistrict } from '../entities/stadium-district.enum';

/**
 * Публичное представление стадиона. Служебные поля модерации
 * (managerId, approvedById, approvedAt, status) наружу не отдаются.
 */
export interface PublicStadium {
  id: string;
  name: string;
  address: string;
  district: StadiumDistrict | null;
  description: string | null;
  phone: string | null;
  photoUrl: string | null;
}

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
