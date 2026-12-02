const ExperienceService = require("./experience.service");
const logger = require("../../utils/logger");

const ExperienceController = {
	async addExperience(req, res) {
		try {
			const data = { ...req.body, userId: req.user._id };
			const result = await ExperienceService.addExperience(data);
			res.status(201).json({
				message: "Experience added",
				data: result,
			});
		} catch (error) {
			logger.error("Experience", "Error creating experience", error);
			res.status(500).json({
				message: "Failed to create experience",
				error: error.message,
			});
		}
	},

	async getExperiences(req, res) {
		try {
			const experiences = await ExperienceService.getExperiencesByUser(
				req.user._id
			);
			res.status(200).json(experiences);
		} catch (error) {
			logger.error("Experience", "Error fetching experiences", error);
			res.status(500).json({
				message: "Failed to retrieve experiences",
				error: error.message,
			});
		}
	},

	async updateExperience(req, res) {
		try {
			const { _id } = req.params;
			const updated = await ExperienceService.updateExperience(
				_id,
				req.body
			);
			res.status(200).json(updated);
		} catch (error) {
			logger.error("Experience", "Error updating experience", error);
			if (error.message === "Experience not found") {
				return res.status(404).json({
					message: "Experience not found",
					error: error.message,
				});
			}
			res.status(500).json({
				message: "Failed to update experience",
				error: error.message,
			});
		}
	},

	async deleteExperience(req, res) {
		try {
			const { _id } = req.params;
			await ExperienceService.deleteExperience(_id);
			res.status(204).send();
		} catch (error) {
			logger.error("Experience", "Error deleting experience", error);
			if (error.message === "Experience not found") {
				return res.status(404).json({
					message: "Experience not found",
					error: error.message,
				});
			}
			res.status(500).json({
				message: "Failed to delete experience",
				error: error.message,
			});
		}
	},
};

module.exports = ExperienceController;
