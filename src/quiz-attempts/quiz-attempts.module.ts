import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionsModule } from '../questions/questions.module';
import { QuizzesModule } from '../quizzes/quizzes.module';
import { Answer } from './entities/answer.entity';
import { QuizAttempt } from './entities/quiz-attempt.entity';
import { QuizAttemptsController } from './quiz-attempts.controller';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizAttemptSummaryView } from './views/quiz-attempt-summary.view';

@Module({
  imports: [
    TypeOrmModule.forFeature([QuizAttempt, Answer, QuizAttemptSummaryView]),
    QuizzesModule,
    QuestionsModule,
  ],
  controllers: [QuizAttemptsController],
  providers: [QuizAttemptsService],
})
export class QuizAttemptsModule {}
