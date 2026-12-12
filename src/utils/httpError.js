const logger = require("./logger");

/**
 * Error with an HTTP status. Throw it from a service when the request itself
 * is the problem; its message is safe to show to the client.
 */
class HttpError extends Error {
	constructor(status, message) {
		super(message);
		this.name = "HttpError";
		this.status = status;
	}
}

const badRequest = (message) => new HttpError(400, message);
const notFound = (message) => new HttpError(404, message);
const conflict = (message) => new HttpError(409, message);

/**
 * Sends the right response for an error caught in a controller: HttpErrors
 * keep their status and message, anything else is logged and sent as a 500.
 */
const sendError = (res, err, context, fallbackMessage) => {
	if (err instanceof HttpError) {
		return res
			.status(err.status)
			.json({ message: err.message, error: err.message });
	}
	logger.error(context, fallbackMessage, err);
	return res
		.status(500)
		.json({ message: fallbackMessage, error: err.message });
};

module.exports = { HttpError, badRequest, notFound, conflict, sendError };
