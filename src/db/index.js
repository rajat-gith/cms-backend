const { Pool } = require("pg");
const config = require("../config");
const logger = require("../utils/logger");

const pool = new Pool(config.db);

pool.query("SELECT NOW()", (err, res) => {
	if (err) {
		logger.error("DB", "Database connection failed", err);
	} else {
		logger.info("DB", "Connected to database");
	}
});

module.exports = pool;
