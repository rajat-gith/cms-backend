const jwt = require("jsonwebtoken");
const config = require("../../config");
const { z } = require("zod");
const UserService = require("../user/user.service");
const logger = require("../../utils/logger");

const authSchema = z.object({
	email: z.string().email(),
	password: z.string().min(6),
});

const validateAuthenticationToken = async (req, res, next) => {
	const authHeader = req.headers["authorization"];
	const token = authHeader && authHeader.split(" ")[1];

	if (!token) {
		return res
			.status(401)
			.json({ message: "Authentication token required." });
	}

	let decoded;
	try {
		decoded = jwt.verify(token, config.jwt.secret);
	} catch (err) {
		logger.warn("Auth", `JWT verification failed: ${err.message}`);
		return res.status(403).json({ message: "Invalid or expired token." });
	}

	// A failure here says nothing about the token, so it must not be reported
	// as an expired one: the frontend logs the user out on that message.
	try {
		const user = await UserService.findUserById(decoded.userId);

		if (!user) {
			return res
				.status(403)
				.json({ message: "Invalid or expired token." });
		}
		req.user = user;
		next();
	} catch (err) {
		logger.error("Auth", "Failed to load the signed-in user", err);
		return res.status(500).json({ message: "Internal server error" });
	}
};

const validateRegister = (req, res, next) => {
	try {
		authSchema.parse(req.body);
		next();
	} catch (error) {
		return res
			.status(400)
			.json({ message: "Validation error", errors: error.errors });
	}
};

const validateLogin = validateRegister;

module.exports = {
	validateAuthenticationToken,
	validateRegister,
	validateLogin,
};
