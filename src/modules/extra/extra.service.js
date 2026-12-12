const pool = require("../../db/index");
const extraQueries = require("./extra.queries");
const { resolvePeriod, toDateOnly } = require("../../utils/validation");
const { badRequest, notFound } = require("../../utils/httpError");

const PROFICIENCY_LEVELS = ["Basic", "Conversational", "Fluent", "Native"];

// Types that store start_date, end_date and is_ongoing, which the API exposes
// as a nested `period`
const PERIOD_TYPES = ["volunteering", "extracurricular"];

// Columns a client may update. Column names go into the SQL text, so they must
// come from this list and never straight from the request body.
const UPDATABLE_COLUMNS = {
	"award-honor": [
		"title",
		"issuer",
		"date_received",
		"description",
		"certificate_link",
		"category",
		"location",
	],
	interest: ["title", "description", "category", "icon"],
	language: ["name", "proficiency", "certification"],
	volunteering: [
		"role",
		"organization",
		"cause",
		"description",
		"location",
		"website",
	],
	extracurricular: [
		"title",
		"organization",
		"position",
		"description",
		"location",
	],
};

const tableMap = {
	"award-honor": "award_honors",
	interest: "interests",
	language: "languages",
	volunteering: "volunteering",
	extracurricular: "extracurricular",
};

const entityMap = {
	"award-honors": { table: "award_honors", singular: "AwardHonor" },
	interests: { table: "interests", singular: "Interest" },
	languages: { table: "languages", singular: "Language" },
	volunteering: { table: "volunteering", singular: "Volunteering" },
	extracurricular: { table: "extracurricular", singular: "Extracurricular" },
};

const getTable = (type) => {
	const table = tableMap[type];
	if (!table) throw new Error(`❌ Invalid schema type: ${type}`);
	return table;
};

const assertProficiency = (proficiency) => {
	if (!proficiency) throw badRequest("Proficiency is required");
	if (!PROFICIENCY_LEVELS.includes(proficiency)) {
		throw badRequest(
			`Proficiency must be one of: ${PROFICIENCY_LEVELS.join(", ")}`
		);
	}
};

const getCreateParams = (type, userId, data) => {
	const period = PERIOD_TYPES.includes(type)
		? resolvePeriod(data.period)
		: null;

	switch (type) {
		case "award-honor":
			return [
				userId,
				data.title,
				data.issuer || null,
				toDateOnly(data.dateReceived, "Date received"),
				data.description || null,
				data.certificateLink || null,
				data.category || null,
				data.location || null,
			];
		case "interest":
			return [
				userId,
				data.title,
				data.description || null,
				data.category || null,
				data.icon || null,
			];
		case "language":
			assertProficiency(data.proficiency);
			return [
				userId,
				data.name,
				data.proficiency,
				data.certification || null,
			];
		case "volunteering":
			return [
				userId,
				data.role,
				data.organization,
				data.cause || null,
				period.startDate,
				period.endDate,
				period.isOngoing,
				data.description || null,
				data.location || null,
				data.website || null,
			];
		case "extracurricular":
			return [
				userId,
				data.title,
				data.organization || null,
				data.position || null,
				period.startDate,
				period.endDate,
				period.isOngoing,
				data.description || null,
				data.location || null,
			];
		default:
			throw new Error(`❌ Invalid type: ${type}`);
	}
};

const getCreateQuery = (type) => {
	switch (type) {
		case "award-honor":
			return extraQueries._createAwardHonor();
		case "interest":
			return extraQueries._createInterest();
		case "language":
			return extraQueries._createLanguage();
		case "volunteering":
			return extraQueries._createVolunteering();
		case "extracurricular":
			return extraQueries._createExtracurricular();
		default:
			throw new Error(`❌ Invalid type: ${type}`);
	}
};

const toCamelCase = (obj) => {
	if (!obj || typeof obj !== "object") return obj;
	const result = {};
	for (const [key, value] of Object.entries(obj)) {
		// (?!^) keeps a leading underscore, so "_id" stays "_id" (not "Id")
		const camelKey = key.replace(/(?!^)_([a-z])/g, (_, letter) =>
			letter.toUpperCase()
		);
		result[camelKey] = value;
	}
	return result;
};

const toSnakeCase = (obj) => {
	if (!obj || typeof obj !== "object") return obj;
	const result = {};
	for (const [key, value] of Object.entries(obj)) {
		const snakeKey = key.replace(
			/[A-Z]/g,
			(letter) => `_${letter.toLowerCase()}`
		);
		result[snakeKey] = value;
	}
	return result;
};

/** For reads: one odd stored value must not make the whole list fail. */
const readDate = (value) => {
	try {
		return toDateOnly(value);
	} catch (e) {
		return value;
	}
};

/** Shapes a row the way the dashboard expects it. */
const formatRow = (type, row) => {
	const item = toCamelCase(row);

	if (type === "award-honor") {
		return { ...item, dateReceived: readDate(item.dateReceived) };
	}
	if (PERIOD_TYPES.includes(type)) {
		const { startDate, endDate, isOngoing, ...rest } = item;
		return {
			...rest,
			period: {
				startDate: readDate(startDate),
				endDate: readDate(endDate),
				isOngoing: Boolean(isOngoing),
			},
		};
	}
	return item;
};

/** Maps an update request to the columns and values to write. */
const getUpdateFields = (type, data, existingRow) => {
	const snakeData = toSnakeCase(data);
	const fields = {};

	for (const column of UPDATABLE_COLUMNS[type]) {
		if (snakeData[column] !== undefined) fields[column] = snakeData[column];
	}

	if (type === "language" && fields.proficiency !== undefined) {
		assertProficiency(fields.proficiency);
	}
	if (fields.date_received !== undefined) {
		fields.date_received = toDateOnly(fields.date_received, "Date received");
	}
	if (PERIOD_TYPES.includes(type) && data.period) {
		const period = resolvePeriod(data.period, toCamelCase(existingRow));
		fields.start_date = period.startDate;
		fields.end_date = period.endDate;
		fields.is_ongoing = period.isOngoing;
	}
	return fields;
};

const ExtraService = {
	async create(type, userId, data) {
		const result = await pool.query(
			getCreateQuery(type),
			getCreateParams(type, userId, data)
		);
		return formatRow(type, result.rows[0]);
	},

	async getAll(type, userId) {
		const result = await pool.query(
			extraQueries._getAllFromTableByUser(getTable(type)),
			[userId]
		);
		return result.rows.map((row) => formatRow(type, row));
	},

	async update(type, _id, userId, data) {
		const table = getTable(type);
		const existing = await pool.query(
			extraQueries._getByIdAndUserFromTable(table),
			[_id, userId]
		);
		if (existing.rows.length === 0) throw notFound("Record not found");

		const fields = getUpdateFields(type, data, existing.rows[0]);
		const columns = Object.keys(fields);
		if (columns.length === 0) throw badRequest("No valid fields to update");

		const result = await pool.query(
			extraQueries._updateByIdAndUserFromTable(table, columns),
			[_id, userId, ...Object.values(fields)]
		);
		if (result.rows.length === 0) throw notFound("Record not found");
		return formatRow(type, result.rows[0]);
	},

	async remove(type, _id, userId) {
		const result = await pool.query(
			extraQueries._deleteByIdAndUserFromTable(getTable(type)),
			[_id, userId]
		);
		if (result.rows.length === 0) throw notFound("Record not found");
		return formatRow(type, result.rows[0]);
	},
};

// Dynamic getter functions like getAwardHonorsByUser
for (const [_, { table, singular }] of Object.entries(entityMap)) {
	const functionName = `get${singular}sByUser`;
	ExtraService[functionName] = async (userId) => {
		const client = await pool.connect();
		try {
			const query = extraQueries._getAllFromTableByUser(table);
			const result = await client.query(query, [userId]);
			return result.rows.map(toCamelCase);
		} finally {
			client.release();
		}
	};
}

module.exports = ExtraService;
