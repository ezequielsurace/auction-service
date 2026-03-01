import { DataSource, DataSourceOptions } from 'typeorm';
import { join } from 'path';
import { User } from '../users/entities/user.entity';
import { Collection } from '../collections/entities/collection.entity';
import { Bid } from '../bids/entities/bid.entity';

export const typeOrmConfig: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USERNAME ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'root',
  database: process.env.DB_DATABASE ?? 'auction-service',
  entities: [User, Collection, Bid],
  migrations: [join(__dirname, '..', 'migrations', '*.js')],
  synchronize: false,
  logging: process.env.DB_LOGGING === 'true',
};

const dataSource = new DataSource(typeOrmConfig);
export default dataSource;
