import {
  Column,
  Entity,
  ForeignKey,
  CreateDateColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { StadiumStatus } from './stadium-status.enum';
import { StadiumDistrict } from './stadium-district.enum';

@Entity('stadiums')
export class Stadium {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ForeignKey('User', { name: 'FK_stadiums_manager', onDelete: 'RESTRICT' })
  @Column({ type: 'uuid', unique: true })
  managerId: string;

  @Column()
  name: string;

  @Column()
  address: string;

  @Column({ type: 'enum', enum: StadiumDistrict, nullable: true })
  district: StadiumDistrict | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Только цифры в формате 7XXXXXXXXXX. */
  @Column({ type: 'varchar', length: 11, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', nullable: true })
  photoUrl: string | null;

  @Column({ type: 'enum', enum: StadiumStatus, default: StadiumStatus.PENDING })
  status: StadiumStatus;

  /** Причина последнего отклонения; стирается при одобрении. */
  @Column({ type: 'text', nullable: true })
  rejectionReason: string | null;

  @ForeignKey('User', { name: 'FK_stadiums_approvedBy', onDelete: 'SET NULL' })
  @Column({ type: 'uuid', nullable: true })
  approvedById: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  approvedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
