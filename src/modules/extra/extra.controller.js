const ExtraService = require("./extra.service");
const logger = require("../../utils/logger");

const ExtraController = {
	async create(req, res) {
		try {
			const userId = req.user._id;
			const type = req.params.type;
			const result = await ExtraService.create(type, userId, req.body);
			res.status(201).json({
				message: `${type} added successfully`,
				data: result,
			});
		} catch (err) {
			logger.error("Extra", "Error creating extra", err);
			res.status(400).json({
				error: err.message || "Failed to create record",
			});
		}
	},

	async getAll(req, res) {
		try {
			const userId = req.user._id;
			const type = req.params.type;
			const result = await ExtraService.getAll(type, userId);
			res.status(200).json({
				data: result,
				count: result.length,
			});
		} catch (err) {
			logger.error("Extra", "Error fetching extras", err);
			res.status(400).json({
				error: err.message || "Failed to fetch records",
			});
		}
	},

	async update(req, res) {
		try {
			const userId = req.user._id;
			const type = req.params.type;
			const _id = req.params._id;
			const result = await ExtraService.update(
				type,
				_id,
				userId,
				req.body
			);
			res.status(200).json({
				message: `${type} updated successfully`,
				data: result,
			});
		} catch (err) {
			logger.error("Extra", "Error updating extra", err);
			res.status(400).json({
				error: err.message || "Failed to update record",
			});
		}
	},

	async remove(req, res) {
		try {
			const userId = req.user._id;
			const type = req.params.type;
			const _id = req.params._id;
			const result = await ExtraService.remove(type, _id, userId);
			res.status(200).json({
				message: `${type} deleted successfully`,
				data: result,
			});
		} catch (err) {
			logger.error("Extra", "Error deleting extra", err);
			res.status(400).json({
				error: err.message || "Failed to delete record",
			});
		}
	},
};

module.exports = ExtraController;
