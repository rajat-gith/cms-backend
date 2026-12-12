const ExperienceService = require("./experience.service");
const { sendError } = require("../../utils/httpError");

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
			sendError(res, error, "Experience", "Failed to create experience");
		}
	},

	async getExperiences(req, res) {
		try {
			const experiences = await ExperienceService.getExperiencesByUser(
				req.user._id
			);
			res.status(200).json(experiences);
		} catch (error) {
			sendError(res, error, "Experience", "Failed to retrieve experiences");
		}
	},

	async updateExperience(req, res) {
		try {
			const { _id } = req.params;
			const updated = await ExperienceService.updateExperience(
				_id,
				req.user._id,
				req.body
			);
			res.status(200).json(updated);
		} catch (error) {
			sendError(res, error, "Experience", "Failed to update experience");
		}
	},

	async deleteExperience(req, res) {
		try {
			const { _id } = req.params;
			await ExperienceService.deleteExperience(_id, req.user._id);
			res.status(204).send();
		} catch (error) {
			sendError(res, error, "Experience", "Failed to delete experience");
		}
	},
};

module.exports = ExperienceController;
