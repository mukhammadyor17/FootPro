import { UserType } from './user.type';

export interface LoginResponse {
  access_token: string;
  user: UserType;
}
