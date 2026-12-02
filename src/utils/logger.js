/**
 * Central logger. Use this instead of console.* so every log line has the
 * same "[Context] message" shape and never leaks sensitive data.
 *
 * Rules:
 * - Never pass request bodies, headers, tokens, credentials, query results
 *   or user PII (emails, names, phone numbers) as the message.
 * - Errors are reduced to name/code/message/stack. The raw error object is
 *   never printed because third-party errors carry request internals
 *   (e.g. GaxiosError.config holds the OAuth client_secret, pg errors hold
 *   row values in `detail`).
 */

const formatError = (err) => {
	if (!err) return "";
	if (!(err instanceof Error)) return String(err);
	const code = err.code ? ` (code: ${err.code})` : "";
	return `${err.stack || `${err.name}: ${err.message}`}${code}`;
};

const format = (context, message) => `[${context}] ${message}`;

const logger = {
	info(context, message) {
		console.log(format(context, message));
	},

	warn(context, message, err) {
		if (err) {
			console.warn(format(context, message), formatError(err));
		} else {
			console.warn(format(context, message));
		}
	},

	error(context, message, err) {
		if (err) {
			console.error(format(context, message), formatError(err));
		} else {
			console.error(format(context, message));
		}
	},
};

module.exports = logger;
