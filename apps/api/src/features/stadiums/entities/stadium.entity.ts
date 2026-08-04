import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('stadiums')
export class Stadium {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  accountId: string;

  @Column()
  name: string;

  @Column()
  address: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
