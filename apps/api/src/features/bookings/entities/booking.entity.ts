import {
  Column,
  CreateDateColumn,
  Entity,
  Exclusion,
  ForeignKey,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BookingStatus } from './booking-status.enum';

/**
 * no_overlapping_bookings — единственная защита от двойных броней на уровне БД. Создан миграцией
 * AddBookingExclusionConstraint; здесь описан, чтобы migration:generate не предлагал его удалить.
 */
@Entity('bookings')
@Exclusion(
  'no_overlapping_bookings',
  `USING gist ("fieldId" WITH =, tstzrange("startTime", "endTime") WITH &&) WHERE (status IN ('reserved', 'confirmed'))`,
)
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_bookings_fieldId')
  @ForeignKey('Field', { name: 'FK_bookings_field', onDelete: 'RESTRICT' })
  @Column({ type: 'uuid' })
  fieldId: string;

  @Column()
  customerName: string;

  @Column()
  customerPhone: string;

  @Column({ type: 'timestamptz' })
  startTime: Date;

  @Column({ type: 'timestamptz' })
  endTime: Date;

  @Column({
    type: 'enum',
    enum: BookingStatus,
    default: BookingStatus.RESERVED,
  })
  status: BookingStatus;

  @Column({ type: 'timestamptz' })
  reservedUntil: Date;

  @Column('numeric', {
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value),
    },
  })
  price: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
