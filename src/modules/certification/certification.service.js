const pool = require("../../db/index");
const queries = require("./certification.queries");
const { toDateOnly, assertDateOrder } = require("../../utils/validation");
const { badRequest } = require("../../utils/httpError");

const resolveDates = (issue, expiration) => {
	const issueDate = toDateOnly(issue, "Issue date");
	const expirationDate = toDateOnly(expiration, "Expiration date");

	if (!issueDate) throw badRequest("Issue date is required");
	assertDateOrder(
		issueDate,
		expirationDate,
		"Expiration date cannot be before issue date"
	);
	return {
		issueDate,
		expirationDate,
		isExpired: Boolean(
			expirationDate && expirationDate < toDateOnly(new Date())
		),
	};
};

class CertificationService {
	static async addCertification(data) {
		const {
			name,
			issuingOrganization,
			credentialId,
			credentialURL,
			category,
			skills,
			userId,
		} = data;

		const { issueDate, expirationDate, isExpired } = resolveDates(
			data.issueDate,
			data.expirationDate
		);

		const client = await pool.connect();
		try {
			const result = await client.query(queries._addCertification(), [
				name,
				issuingOrganization,
				issueDate,
				expirationDate,
				isExpired,
				credentialId,
				credentialURL,
				category,
				skills,
				userId,
			]);
			return result.rows[0];
		} finally {
			client.release();
		}
	}

	static async getCertificationsByUser(userId) {
		const client = await pool.connect();
		try {
			const result = await client.query(
				queries._getCertificationsByUser(),
				[userId]
			);
			return result.rows;
		} finally {
			client.release();
		}
	}

	static async updateCertification(certId, updates, existing) {
		const {
			name,
			issuingOrganization,
			credentialId,
			credentialURL,
			category,
			skills,
		} = updates;

		// An empty expiration date clears it; one left out keeps the old value
		const { issueDate, expirationDate, isExpired } = resolveDates(
			updates.issueDate || existing.issueDate,
			updates.expirationDate !== undefined
				? updates.expirationDate
				: existing.expirationDate
		);

		const client = await pool.connect();
		try {
			const result = await client.query(queries._updateCertification(), [
				certId,
				name,
				issuingOrganization,
				issueDate,
				expirationDate,
				isExpired,
				credentialId,
				credentialURL,
				category,
				skills,
			]);
			return result.rows[0];
		} finally {
			client.release();
		}
	}

	static async deleteCertification(certId) {
		const client = await pool.connect();
		try {
			const result = await client.query(queries._deleteCertification(), [
				certId,
			]);
			return result.rows[0];
		} finally {
			client.release();
		}
	}

	static async getCertificationById(certId) {
		const client = await pool.connect();
		try {
			const result = await client.query(queries._getCertificationById(), [
				certId,
			]);
			return result.rows[0];
		} finally {
			client.release();
		}
	}

	static async getCertificationByIdAndUser(certId, userId) {
		const client = await pool.connect();
		try {
			const result = await client.query(
				queries._getCertificationByIdAndUser(),
				[certId, userId]
			);
			return result.rows[0];
		} finally {
			client.release();
		}
	}

	static async getExpiredCertifications(userId) {
		const client = await pool.connect();
		try {
			const result = await client.query(
				queries._getExpiredCertifications(),
				[userId]
			);
			return result.rows;
		} finally {
			client.release();
		}
	}

	static async getActiveCertifications(userId) {
		const client = await pool.connect();
		try {
			const result = await client.query(
				queries._getActiveCertifications(),
				[userId]
			);
			return result.rows;
		} finally {
			client.release();
		}
	}

	static async getCertificationsByCategory(userId, category) {
		const client = await pool.connect();
		try {
			const result = await client.query(
				queries._getCertificationsByCategory(),
				[userId, category]
			);
			return result.rows;
		} finally {
			client.release();
		}
	}

	static async searchCertifications(userId, searchTerm) {
		const client = await pool.connect();
		try {
			const result = await client.query(queries._searchCertifications(), [
				userId,
				searchTerm,
			]);
			return result.rows;
		} finally {
			client.release();
		}
	}
}

module.exports = CertificationService;