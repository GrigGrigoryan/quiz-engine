import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizAttemptsController } from './quiz-attempts.controller';
import { QuizAttempt } from './entities/quiz-attempt.entity';
import { Answer } from './entities/answer.entity';
import { QuizAttemptSummaryView } from './views/quiz-attempt-summary.view';
import { AnswerDetailView } from './views/answer-detail.view';
import { MaterializedViewRefreshService } from '../database/materialized-view-refresh.service';
import { QuizzesModule } from '../quizzes/quizzes.module';
import { QuestionsModule } from '../questions/questions.module';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      QuizAttempt,
      Answer,
      QuizAttemptSummaryView,
      AnswerDetailView,
    ]),
    QuizzesModule,
    QuestionsModule,
    CommonModule,
  ],
  controllers: [QuizAttemptsController],
  providers: [QuizAttemptsService, MaterializedViewRefreshService],
  exports: [QuizAttemptsService],
})
export class QuizAttemptsModule {}
