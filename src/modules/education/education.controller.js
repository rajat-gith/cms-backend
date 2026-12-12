const EducationService = require("./education.service");
const { sendError } = require("../../utils/httpError");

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
			sendError(res, err, "Education", "Failed to create education");
		}
	}

	static async getEducations(req, res) {
		try {
			const eduList = await EducationService.getEducationsByUser(
				req.user._id
			);
			res.status(200).json({ data: eduList });
		} catch (err) {
			sendError(res, err, "Education", "Failed to get education");
		}
	}

	static async updateEducation(req, res) {
		try {
			const edu = await EducationService.updateEducation(
				req.params._id,
				req.user._id,
				req.body
			);
			res.status(200).json(edu);
		} catch (err) {
			sendError(res, err, "Education", "Failed to update education");
		}
	}
	static async deleteEducation(req, res) {
		try {
			await EducationService.deleteEducation(
				req.params._id,
				req.user._id
			);
			res.json({ message: "Deleted successfully" });
		} catch (err) {
			sendError(res, err, "Education", "Failed to delete education");
		}
	}
}

module.exports = EducationController;
