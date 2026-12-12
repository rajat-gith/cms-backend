const experienceQueries = require("./experience.queries");
const pool = require("../../db/index");
const { resolvePeriod } = require("../../utils/validation");
const { notFound } = require("../../utils/httpError");

// This module calls the flag `ongoing`; the shared helper uses `isOngoing`
const resolveExperiencePeriod = (period, existingRow) =>
	resolvePeriod(
		period && {
			startDate: period.startDate,
			endDate: period.endDate,
			isOngoing: period.ongoing,
		},
		existingRow && {
			startDate: existingRow.start_date,
			endDate: existingRow.end_date,
			isOngoing: existingRow.ongoing,
		}
	);

class ExperienceService {
	static async addExperience(data) {
		const {
			userId,
			title,
			company,
			location,
			employmentType,
			period,
			description,
			technologiesUsed,
		} = data;
		const { startDate, endDate, isOngoing } =
			resolveExperiencePeriod(period);

		const result = await pool.query(experienceQueries._addExperienceQuery(), [
			userId,
			title,
			company,
			location || null,
			employmentType,
			startDate,
			endDate,
			isOngoing,
			description || null,
			technologiesUsed || [],
		]);
		return ExperienceService.transformExperienceData(result.rows[0]);
	}

	static async getExperiencesByUser(userId) {
		const result = await pool.query(
			experienceQueries._getExperiencesByUserQuery(),
			[userId]
		);
		return result.rows.map((row) =>
			ExperienceService.transformExperienceData(row)
		);
	}

	static async updateExperience(_id, userId, updates) {
		const existing = await pool.query(
			experienceQueries._getExperienceByIdQuery(),
			[_id, userId]
		);
		if (existing.rows.length === 0) throw notFound("Experience not found");

		const {
			title,
			company,
			location,
			employmentType,
			period,
			description,
			technologiesUsed,
		} = updates;
		const { startDate, endDate, isOngoing } = resolveExperiencePeriod(
			period,
			existing.rows[0]
		);

		const result = await pool.query(
			experienceQueries._updateExperienceQuery(),
			[
				title,
				company,
				location,
				employmentType,
				startDate,
				endDate,
				isOngoing,
				description,
				technologiesUsed,
				_id,
				userId,
			]
		);
		if (result.rows.length === 0) throw notFound("Experience not found");
		return ExperienceService.transformExperienceData(result.rows[0]);
	}

	static async deleteExperience(_id, userId) {
		const result = await pool.query(
			experienceQueries._deleteExperienceQuery(),
			[_id, userId]
		);
		if (result.rows.length === 0) throw notFound("Experience not found");
		return ExperienceService.transformExperienceData(result.rows[0]);
	}

	static transformExperienceData(row) {
		return {
			_id: row._id,
			userId: row.user_id,
			title: row.title,
			company: row.company,
			location: row.location,
			employmentType: row.employment_type,
			period: {
				startDate: row.start_date,
				endDate: row.end_date,
				ongoing: row.ongoing,
			},
			description: row.description,
			technologiesUsed: row.technologies_used,
			createdAt: row.created_at,
			updatedAt: row.updated_at,
		};
	}
}

module.exports = ExperienceService;
