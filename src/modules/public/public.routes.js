const express = require("express");
const apiKeyAuthFromQuery = require("../apiCredential/apiKeyauth.middleware");
const publicRateLimit = require("./publicRateLimit.middleware");
const PublicController = require("./public.controller");

const router = express.Router();

router.get("/:entity", apiKeyAuthFromQuery, publicRateLimit, PublicController.getEntityData);
router.get(
	"/:module/:entity",
	apiKeyAuthFromQuery,
	publicRateLimit,
	PublicController.getEntityData
);

// Behind the API key check like every other public path, so a request without
// credentials always gets a 401
router.get("/", apiKeyAuthFromQuery, (req, res) => {
	res.status(400).json({
		message: "Missing entity. Use /public/:entity or /public/:module/:entity",
	});
});

module.exports = router;    