import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { StadiumDistrict } from '../../stadiums/entities/stadium-district.enum';
import { ApplicationStatus } from './application-status.enum';

/** Заявка владельца стадиона без регистрации. */
@Entity('applications')
export class Application {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'PK_applications',
  })
  id: string;

  @Column({
    type: 'enum',
    enum: ApplicationStatus,
    default: ApplicationStatus.NEW,
  })
  status: ApplicationStatus;

  @Column({ type: 'varchar', length: 100 })
  contactName: string;

  @Column({ type: 'varchar', length: 16 })
  phone: string;

  @Column({ type: 'varchar', length: 200 })
  stadiumName: string;

  @Column({ type: 'enum', enum: StadiumDistrict, nullable: true })
  district: StadiumDistrict | null;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  processedAt: Date | null;
}
