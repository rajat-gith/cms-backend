const EducationService = require("./education.service");
const logger = require("../../utils/logger");

class EducationController {
	static async addEducation(req, res) {
		try {
			const data = { ...req.body, userId: req.user._id };
			const edu = await EducationService.createEducation(data);
			res.status(201).json({
				message: "Education added",
				data: edu,
			});
		} catch (err) {
			logger.error("Education", "Error creating education", err);
			res.status(500).json({
				message: "Failed to create education",
				error: err.message,
			});
		}
	}

	static async getEducations(req, res) {
		try {
			const eduList = await EducationService.getEducationsByUser(
				req.user._id
			);
			res.status(200).json({ data: eduList });
		} catch (err) {
			logger.error("Education", "Error fetching education", err);
			res.status(500).json({
				message: "Failed to get education",
				error: err.message,
			});
		}
	}

	static async updateEducation(req, res) {
		try {
			const edu = await EducationService.updateEducation(
				req.params._id,
				req.user._id,
				req.body
			);
			if (!edu)
				return res
					.status(404)
					.json({ message: "Education not found or not authorized" });
			res.status(200).json(edu);
		} catch (err) {
			logger.error("Education", "Error updating education", err);
			res.status(500).json({
				message: "Failed to update education",
				error: err.message,
			});
		}
	}
	static async deleteEducation(req, res) {
		try {
			await EducationService.deleteEducation(req.params._id);
			res.json({ message: "Deleted successfully" });
		} catch (err) {
			logger.error("Education", "Error deleting education", err);
			res.status(500).json({
				message: "Failed to delete education",
				error: err.message,
			});
		}
	}
}

module.exports = EducationController;
