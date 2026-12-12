const SkillService = require("./skill.service");
const { sendError } = require("../../utils/httpError");

const SkillController = {
	async addSkill(req, res) {
		try {
			const data = { ...req.body, userId: req.user._id };
			const skill = await SkillService.addSkill(data);
			res.status(201).json({
				message: "Skill added successfully",
				data: skill,
			});
		} catch (error) {
			sendError(res, error, "Skill", "Failed to add skill");
		}
	},

	async getSkills(req, res) {
		try {
			const skills = await SkillService.getSkillsByUser(req.user._id);
			res.json({
				message: "Skills retrieved successfully",
				data: skills,
			});
		} catch (error) {
			sendError(res, error, "Skill", "Failed to fetch skills");
		}
	},

	async getSkillById(req, res) {
		try {
			const skill = await SkillService.getSkillByIdAndUser(
				req.params._id,
				req.user._id
			);
			if (!skill) {
				return res.status(404).json({
					message: "Skill not found",
				});
			}
			res.json({
				message: "Skill retrieved successfully",
				data: skill,
			});
		} catch (error) {
			sendError(res, error, "Skill", "Failed to fetch skill");
		}
	},

	async updateSkill(req, res) {
		try {
			const updated = await SkillService.updateSkill(
				req.params._id,
				req.body,
				req.user._id
			);
			res.json({
				message: "Skill updated successfully",
				data: updated,
			});
		} catch (error) {
			sendError(res, error, "Skill", "Failed to update skill");
		}
	},

	async deleteSkill(req, res) {
		try {
			await SkillService.deleteSkill(req.params._id, req.user._id);
			res.json({
				message: "Skill deleted successfully",
			});
		} catch (error) {
			sendError(res, error, "Skill", "Failed to delete skill");
		}
	},
};

module.exports = SkillController;
