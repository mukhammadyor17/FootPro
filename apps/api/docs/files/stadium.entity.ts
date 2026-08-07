import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Field } from '../../fields/entities/field.entity';

export enum StadiumStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Entity('stadiums')
export class Stadium {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // 1 менеджер = 1 стадион → unique constraint на manager_id
  @OneToOne(() => User, (user) => user.managedStadium, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'manager_id' })
  manager: User;

  @Column({ name: 'manager_id', unique: true })
  managerId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ type: 'enum', enum: StadiumStatus, default: StadiumStatus.PENDING })
  status: StadiumStatus;

  // Кто из супер-админов одобрил (SET NULL — не терять стадион при удалении админа)
  @ManyToOne(() => User, (user) => user.approvedStadiums, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'approved_by' })
  approvedBy: User | null;

  @Column({ name: 'approved_by', nullable: true })
  approvedById: string | null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt: Date | null;

  @OneToMany(() => Field, (field) => field.stadium)
  fields: Field[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
