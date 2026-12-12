const { badRequest } = require("./httpError");

const pad = (n) => String(n).padStart(2, "0");

/**
 * Normalizes a date to "YYYY-MM-DD" (null when empty). Accepts "YYYY-MM"
 * (first day of the month), "YYYY-MM-DD", ISO timestamps, and the Date
 * objects pg returns for date columns (which are at local midnight).
 */
const toDateOnly = (value, label = "Date") => {
	if (value === null || value === undefined || value === "") return null;

	if (value instanceof Date) {
		if (Number.isNaN(value.getTime())) {
			throw badRequest(`${label} is not a valid date`);
		}
		return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(
			value.getDate()
		)}`;
	}

	const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?(?:$|[T ])/.exec(String(value));
	if (match) {
		const [, year, month, day = "01"] = match;
		const parsed = new Date(Date.UTC(+year, +month - 1, +day));
		// Rejects overflow such as 2024-02-31, which Date would roll over
		if (
			parsed.getUTCMonth() === +month - 1 &&
			parsed.getUTCDate() === +day
		) {
			return `${year}-${month}-${day}`;
		}
	}
	throw badRequest(`${label} is not a valid date`);
};

/** Throws a 400 if `end` is before `start`. Takes "YYYY-MM-DD" or null. */
const assertDateOrder = (
	start,
	end,
	message = "End date cannot be before start date"
) => {
	if (start && end && end < start) throw badRequest(message);
};

/**
 * Works out the period to store: values in `updates` win, anything left out
 * keeps its `existing` value, and an ongoing period has no end date.
 */
const resolvePeriod = (updates = {}, existing = {}) => {
	const pick = (key) =>
		updates[key] !== undefined ? updates[key] : existing[key];

	const isOngoing = Boolean(pick("isOngoing"));
	const startDate = toDateOnly(pick("startDate"), "Start date");
	const endDate = isOngoing ? null : toDateOnly(pick("endDate"), "End date");

	// A row saved before this check existed can hold a bad range. Only object
	// when the request touches the period, so its other fields stay editable.
	if (Object.keys(updates).length > 0) assertDateOrder(startDate, endDate);
	return { startDate, endDate, isOngoing };
};

const PHONE_CHARS = /^\+?[\d\s().-]+$/;

/** Digits with optional +, spaces, dots, dashes, brackets; 7-15 digits. */
const isValidPhone = (value) => {
	const phone = String(value).trim();
	const digitCount = phone.replace(/\D/g, "").length;
	return PHONE_CHARS.test(phone) && digitCount >= 7 && digitCount <= 15;
};

module.exports = {
	toDateOnly,
	assertDateOrder,
	resolvePeriod,
	isValidPhone,
};
