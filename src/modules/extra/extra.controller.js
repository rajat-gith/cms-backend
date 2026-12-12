const ExtraService = require("./extra.service");
const logger = require("../../utils/logger");
const { HttpError } = require("../../utils/httpError");

// Other failures are reported as 400 here rather than 500, as they always were
const sendExtraError = (res, err, fallbackMessage) => {
	const isHttpError = err instanceof HttpError;
	if (!isHttpError) logger.error("Extra", fallbackMessage, err);

	const message = err.message || fallbackMessage;
	res.status(isHttpError ? err.status : 400).json({ message, error: message });
};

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
			sendExtraError(res, err, "Failed to create record");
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
			sendExtraError(res, err, "Failed to fetch records");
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
			sendExtraError(res, err, "Failed to update record");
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
			sendExtraError(res, err, "Failed to delete record");
		}
	},
};

module.exports = ExtraController;
