import type { District } from './stadiums.js';

// Заявка владельца стадиона: без регистрации, супер-админ перезванивает и создаёт кабинет.

export type ApplicationStatus = 'new' | 'approved' | 'rejected';

/** POST /applications */
export interface CreateApplicationRequest {
  contactName: string;
  /** `+7XXXXXXXXXX` */
  phone: string;
  stadiumName: string;
  district?: District | null;
  comment?: string | null;
}

/** GET /admin/applications */
export interface AdminApplication {
  id: string;
  status: ApplicationStatus;
  contactName: string;
  phone: string;
  stadiumName: string;
  district: District | null;
  comment: string | null;
  /** ISO 8601 */
  createdAt: string;
  processedAt: string | null;
}
