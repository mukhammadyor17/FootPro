import {
  Column,
  CreateDateColumn,
  Entity,
  ForeignKey,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FieldSurface } from './field-surface.enum';

@Entity('fields')
export class Field {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_fields_stadiumId')
  @ForeignKey('Stadium', { name: 'FK_fields_stadium', onDelete: 'CASCADE' })
  @Column({ type: 'uuid' })
  stadiumId: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: FieldSurface })
  surface: FieldSurface;

  @Column()
  capacity: number;

  @Column('numeric', {
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value),
    },
  })
  pricePerHour: number;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
