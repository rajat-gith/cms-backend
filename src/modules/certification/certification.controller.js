const CertificationService = require("./certification.service");
const { sendError } = require("../../utils/httpError");

const CertificationController = {
	async add(req, res) {
		try {
			const payload = {
				...req.body,
				userId: req.user._id,
			};
			const cert = await CertificationService.addCertification(payload);
			res.status(201).json({
				message: "Certification added successfully",
				data: cert,
			});
		} catch (err) {
			sendError(res, err, "Certification", "Failed to add certification");
		}
	},

	async getAll(req, res) {
		try {
			const certs = await CertificationService.getCertificationsByUser(
				req.user._id
			);
			res.json({
				message: "Certifications retrieved successfully",
				data: certs,
			});
		} catch (err) {
			sendError(res, err, "Certification", "Failed to fetch certifications");
		}
	},

	async update(req, res) {
		try {
			// Check if certification belongs to the user
			const existingCert =
				await CertificationService.getCertificationByIdAndUser(
					req.params._id,
					req.user._id
				);

			if (!existingCert) {
				return res.status(404).json({
					message:
						"Certification not found or you don't have permission to update it",
				});
			}

			const updated = await CertificationService.updateCertification(
				req.params._id,
				req.body,
				existingCert
			);

			res.json({
				message: "Certification updated successfully",
				data: updated,
			});
		} catch (err) {
			sendError(res, err, "Certification", "Failed to update certification");
		}
	},

	async delete(req, res) {
		try {
			// Check if certification belongs to the user
			const existingCert =
				await CertificationService.getCertificationByIdAndUser(
					req.params._id,
					req.user._id
				);

			if (!existingCert) {
				return res.status(404).json({
					message:
						"Certification not found or you don't have permission to delete it",
				});
			}

			await CertificationService.deleteCertification(req.params._id);
			res.json({ message: "Certification deleted successfully" });
		} catch (err) {
			sendError(res, err, "Certification", "Failed to delete certification");
		}
	},

	async getById(req, res) {
		try {
			const cert = await CertificationService.getCertificationByIdAndUser(
				req.params._id,
				req.user._id
			);

			if (!cert) {
				return res.status(404).json({
					message: "Certification not found",
				});
			}

			res.json({
				message: "Certification retrieved successfully",
				data: cert,
			});
		} catch (err) {
			sendError(res, err, "Certification", "Error fetching certification");
		}
	},

	async getExpired(req, res) {
		try {
			const certs = await CertificationService.getExpiredCertifications(
				req.user._id
			);
			res.json({
				message: "Expired certifications retrieved successfully",
				data: certs,
			});
		} catch (err) {
			sendError(res, err, "Certification", "Failed to fetch expired certifications");
		}
	},

	async getActive(req, res) {
		try {
			const certs = await CertificationService.getActiveCertifications(
				req.user._id
			);
			res.json({
				message: "Active certifications retrieved successfully",
				data: certs,
			});
		} catch (err) {
			sendError(res, err, "Certification", "Failed to fetch active certifications");
		}
	},

	async getByCategory(req, res) {
		try {
			const { category } = req.params;
			const certs =
				await CertificationService.getCertificationsByCategory(
					req.user._id,
					category
				);
			res.json({
				message: `Certifications in category '${category}' retrieved successfully`,
				data: certs,
			});
		} catch (err) {
			sendError(res, err, "Certification", "Failed to fetch certifications by category");
		}
	},

	async search(req, res) {
		try {
			const { q } = req.query;
			if (!q) {
				return res.status(400).json({
					message: "Search query parameter 'q' is required",
				});
			}

			const certs = await CertificationService.searchCertifications(
				req.user._id,
				q
			);
			res.json({
				message: "Search completed successfully",
				data: certs,
			});
		} catch (err) {
			sendError(res, err, "Certification", "Failed to search certifications");
		}
	},
};

module.exports = CertificationController;
