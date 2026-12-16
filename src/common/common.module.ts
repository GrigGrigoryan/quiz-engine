import { Module } from '@nestjs/common';
import { UserContextService } from './context/user-context.service';

@Module({
  providers: [UserContextService],
  exports: [UserContextService],
})
export class CommonModule {}
