const { Pool } = require("pg");
const config = require("../config");
const logger = require("../utils/logger");

const pool = new Pool({
	...config.db,
	// pg closes idle connections after 10s by default, so most saves had to
	// wait for a new TLS connection to the hosted database first.
	idleTimeoutMillis: 5 * 60 * 1000,
	keepAlive: true,
});

// Idle clients emit this when the server drops them; unhandled, it would
// crash the process.
pool.on("error", (err) => {
	logger.error("DB", "Idle database client error", err);
});

pool.query("SELECT NOW()", (err, res) => {
	if (err) {
		logger.error("DB", "Database connection failed", err);
	} else {
		logger.info("DB", "Connected to database");
	}
});

module.exports = pool;
