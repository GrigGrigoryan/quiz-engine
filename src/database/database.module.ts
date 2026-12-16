import { Module } from '@nestjs/common';
import { DatabaseSeederService } from './database-seeder.service';
import { MaterializedViewRefreshService } from './materialized-view-refresh.service';

@Module({
  providers: [DatabaseSeederService, MaterializedViewRefreshService],
  exports: [MaterializedViewRefreshService],
})
export class DatabaseModule {}
