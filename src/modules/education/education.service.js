const educationQueries = require("./education.queries");
const pool = require("../../db/index");
const { resolvePeriod } = require("../../utils/validation");
const { notFound } = require("../../utils/httpError");

class EducationService {
	static mapRowToEducation(row) {
		if (!row) return null;
		return {
			_id: row._id,
			courseName: row.courseName,
			institute: row.institute,
			periodOfCourse: {
				startDate: row.startDate,
				endDate: row.endDate,
				isOngoing: row.isOngoing,
			},
			degree: row.degree,
			skills: row.skills,
			courseworks: row.courseworks,
			grades: {
				type: row.gradeType,
				value: row.gradeValue,
			},
			userId: row.userId,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
		};
	}

	static async createEducation(data) {
		const {
			courseName,
			institute,
			periodOfCourse,
			degree,
			skills,
			courseworks,
			grades: { type: gradeType, value: gradeValue },
			userId,
		} = data;
		const { startDate, endDate, isOngoing } = resolvePeriod(periodOfCourse);

		const result = await pool.query(
			educationQueries._createEducationQuery(),
			[
				courseName,
				institute,
				startDate,
				endDate,
				isOngoing,
				degree || null,
				skills || [],
				courseworks || [],
				gradeType,
				gradeValue,
				userId,
			]
		);
		return EducationService.mapRowToEducation(result.rows[0]);
	}

	static async getEducationsByUser(userId) {
		const result = await pool.query(
			educationQueries._getEducationsByUserQuery(),
			[userId]
		);
		return result.rows.map(EducationService.mapRowToEducation);
	}

	static async updateEducation(_id, userId, updates) {
		const existing = await pool.query(
			educationQueries._getEducationByIdQuery(),
			[_id, userId]
		);
		if (existing.rows.length === 0) throw notFound("Education not found");

		const {
			courseName,
			institute,
			periodOfCourse,
			degree,
			skills,
			courseworks,
			grades,
		} = updates;
		const { startDate, endDate, isOngoing } = resolvePeriod(
			periodOfCourse,
			existing.rows[0]
		);

		const result = await pool.query(
			educationQueries._updateEducationQuery(),
			[
				courseName,
				institute,
				startDate,
				endDate,
				isOngoing,
				degree,
				skills,
				courseworks,
				grades?.type,
				grades?.value,
				_id,
				userId,
			]
		);
		if (result.rows.length === 0) throw notFound("Education not found");
		return EducationService.mapRowToEducation(result.rows[0]);
	}

	static async deleteEducation(educationId, userId) {
		const result = await pool.query(
			educationQueries._deleteEducationQuery(),
			[educationId, userId]
		);
		if (result.rows.length === 0) throw notFound("Education not found");
		return EducationService.mapRowToEducation(result.rows[0]);
	}
}

module.exports = EducationService;
