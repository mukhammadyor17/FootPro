import {
  Column,
  Entity,
  CreateDateColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { StadiumStatus } from './stadium-status.enum';

@Entity('stadiums')
export class Stadium {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  managerId: string;

  @Column()
  name: string;

  @Column()
  address: string;

  @Column({ type: 'enum', enum: StadiumStatus, default: StadiumStatus.PENDING })
  status: StadiumStatus;

  @Column({ type: 'uuid', nullable: true })
  approvedById: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  approvedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
