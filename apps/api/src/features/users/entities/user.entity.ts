import {
  Column,
  Entity,
  CreateDateColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserRole } from '@/shared/enums/user-role.enum';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ unique: true })
  username: string;

  @Column()
  passwordHash: string;

  @Column({ type: 'enum', enum: UserRole })
  role: UserRole;

  @Column({ default: false })
  isSystem: boolean;

  /** Заблокированный менеджер не входит, его стадион скрыт из каталога. */
  @Column({ type: 'timestamptz', nullable: true })
  blockedAt: Date | null;

  /** Пароль выдал супер-админ: до смены кабинет закрыт. */
  @Column({ default: false })
  mustChangePassword: boolean;

  /** Токены, выданные раньше, не действуют: сдвигается при смене и сбросе пароля. */
  @Column({ type: 'timestamptz', nullable: true })
  sessionsValidFrom: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
