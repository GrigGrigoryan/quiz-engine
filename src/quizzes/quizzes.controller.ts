import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { QuizResponseDto } from './dto/quiz-response.dto';
import { UpdateQuizDto } from './dto/update-quiz.dto';
import { QuizzesService } from './quizzes.service';

@ApiTags('quizzes')
@Controller('quizzes')
@ApiBearerAuth()
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a quiz (admin)' })
  @ApiResponse({ status: 201, type: QuizResponseDto })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateQuizDto): Promise<QuizResponseDto> {
    return this.quizzesService.create(user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List quizzes' })
  @ApiResponse({ status: 200, type: [QuizResponseDto] })
  findAll(@CurrentUser() user: AuthUser): Promise<QuizResponseDto[]> {
    return this.quizzesService.findAll(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a quiz' })
  @ApiResponse({ status: 200, type: QuizResponseDto })
  @ApiResponse({ status: 404, description: 'Quiz not found' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<QuizResponseDto> {
    return this.quizzesService.findVisible(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a quiz (admin)' })
  @ApiResponse({ status: 200, type: QuizResponseDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuizDto,
  ): Promise<QuizResponseDto> {
    return this.quizzesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a quiz (admin)' })
  @ApiResponse({ status: 200 })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.quizzesService.remove(id);
  }
}
