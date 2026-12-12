const pool = require("../../db/index");
const skillQueries = require("./skill.queries");
const { badRequest, conflict, notFound } = require("../../utils/httpError");

const duplicateSkill = (name) => conflict(`You already have the skill "${name}"`);

class SkillService {
	static mapDbRowToSkill(row) {
		if (!row) return null;
		return {
			_id: row._id,
			name: row.name,
			level: row.level,
			category: row.category,
			userId: row.userId,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
		};
	}

	static async addSkill(data) {
		const { level, category, userId } = data;
		const name = data.name?.trim();
		if (!name) throw badRequest("Skill name is required");

		const duplicate = await pool.query(
			skillQueries._findSkillByNameQuery(),
			[userId, name]
		);
		if (duplicate.rows.length > 0) {
			throw duplicateSkill(duplicate.rows[0].name);
		}

		const result = await pool.query(skillQueries._addSkillQuery(), [
			name,
			level,
			category,
			userId,
		]);
		return SkillService.mapDbRowToSkill(result.rows[0]);
	}

	static async getSkillsByUser(userId) {
		const result = await pool.query(skillQueries._getSkillsByUserQuery(), [
			userId,
		]);
		return result.rows.map(SkillService.mapDbRowToSkill);
	}

	static async updateSkill(skillId, updates, userId) {
		const { level, category } = updates;
		const name = updates.name?.trim();
		if (updates.name !== undefined && !name) {
			throw badRequest("Skill name is required");
		}

		if (name) {
			const { rows: sameName } = await pool.query(
				skillQueries._findSkillByNameQuery(),
				[userId, name]
			);
			// If this skill is in the list its name isn't really changing, so
			// a duplicate saved earlier can still have its level edited
			if (
				sameName.length > 0 &&
				!sameName.some((skill) => String(skill._id) === String(skillId))
			) {
				throw duplicateSkill(sameName[0].name);
			}
		}

		const result = await pool.query(skillQueries._updateSkillQuery(), [
			skillId,
			name,
			level,
			category,
			userId,
		]);
		if (result.rows.length === 0) {
			throw notFound("Skill not found or access denied");
		}
		return SkillService.mapDbRowToSkill(result.rows[0]);
	}

	static async deleteSkill(skillId, userId) {
		const result = await pool.query(skillQueries._deleteSkillQuery(), [
			skillId,
			userId,
		]);
		if (result.rows.length === 0) {
			throw notFound("Skill not found or access denied");
		}
		return result.rows[0];
	}

	static async getSkillById(skillId) {
		const client = await pool.connect();

		try {
			const result = await client.query(
				skillQueries._getSkillByIdQuery(),
				[skillId]
			);
			return SkillService.mapDbRowToSkill(result.rows[0]);
		} finally {
			client.release();
		}
	}

	static async getSkillByIdAndUser(skillId, userId) {
		const client = await pool.connect();

		try {
			const result = await client.query(
				skillQueries._getSkillByIdAndUserQuery(),
				[skillId, userId]
			);
			return SkillService.mapDbRowToSkill(result.rows[0]);
		} finally {
			client.release();
		}
	}
}

module.exports = SkillService;