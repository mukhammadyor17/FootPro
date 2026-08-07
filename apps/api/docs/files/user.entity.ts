import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { Stadium } from '../../stadiums/entities/stadium.entity';

export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  STADIUM_MANAGER = 'stadium_manager',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ type: 'enum', enum: UserRole })
  role: UserRole;

  // Единственный супер-админ помечается true при сидинге.
  // Нельзя удалить и нельзя сменить роль — проверяется в UsersService + DB trigger.
  @Column({ name: 'is_system', default: false })
  isSystem: boolean;

  // Заполнено только если role = stadium_manager (1 менеджер = 1 стадион)
  @OneToOne(() => Stadium, (stadium) => stadium.manager)
  managedStadium: Stadium;

  // Стадионы, которые этот пользователь одобрил (если role = super_admin)
  @OneToMany(() => Stadium, (stadium) => stadium.approvedBy)
  approvedStadiums: Stadium[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
