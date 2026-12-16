import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Injectable()
export class MaterializedViewRefreshService {
	private readonly concurrently: string;
	
	constructor(@InjectDataSource() private dataSource: DataSource) {
		this.concurrently = process.env.NODE_ENV === 'test' ? '' : 'CONCURRENTLY';
	}
	
	private refresh(view: string) {
		return this.dataSource.query(
			`REFRESH MATERIALIZED VIEW ${this.concurrently} ${view}`
		);
	}
	
	async refreshAllViews() {
		await Promise.all([
			this.refresh('quiz_attempt_summary'),
			this.refresh('quiz_summary'),
			this.refresh('answer_detail'),
		]);
	}
	
	async refreshQuizAttemptSummary() {
		return this.refresh('quiz_attempt_summary');
	}
	
	async refreshQuizSummary() {
		return this.refresh('quiz_summary');
	}
	
	async refreshAnswerDetail() {
		return this.refresh('answer_detail');
	}
	
	async refreshQuizAttemptRelated() {
		await Promise.all([
			this.refresh('quiz_attempt_summary'),
			this.refresh('answer_detail'),
		]);
	}
}
