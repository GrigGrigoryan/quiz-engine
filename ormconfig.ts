import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { dataSourceOptions } from './src/config/data-source-options';

config();

export default new DataSource(dataSourceOptions());
