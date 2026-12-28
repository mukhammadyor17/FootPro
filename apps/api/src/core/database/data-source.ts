import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env.validation';
import { config } from './orm.config';

validateEnv(process.env);

export default new DataSource(config);
