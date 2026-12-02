const logger = require("../../utils/logger");

const UserService = require("../user/user.service");
const EducationService = require("../education/education.service");
const ExperienceService = require("../experience/experience.service");
const ProjectService = require("../project/project.service");
const SkillService = require("../skill/skill.service");
const CertificationService = require("../certification/certification.service");
const BlogService = require("../blog/blog.service");
const SocialProfileService = require("../socialProfile/socialProfile.service");
const ExtraService = require("../extra/extra.service");

/**
 * Explicit allowlist of what the public API exposes. Paths that are not
 * listed here return 400; nothing is resolved from the URL dynamically.
 *
 * Key: "<entity>" for GET /public/:entity, "<module>/<entity>" for
 * GET /public/:module/:entity. Value: [service, method]; the method is
 * called with the API key owner's user id.
 */
const PUBLIC_ENTITIES = {
	profile: [UserService, "findUserById"],
	education: [EducationService, "getEducationsByUser"],
	experience: [ExperienceService, "getExperiencesByUser"],
	project: [ProjectService, "getProjectsByUser"],
	skill: [SkillService, "getSkillsByUser"],
	certification: [CertificationService, "getCertificationsByUser"],
	blog: [BlogService, "getBlogsByUser"],
	socialProfile: [SocialProfileService, "getSocialProfileByUser"],

	"extra/interests": [ExtraService, "getInterestsByUser"],
	"extra/languages": [ExtraService, "getLanguagesByUser"],
	"extra/volunteering": [ExtraService, "getVolunteeringsByUser"],
	"extra/extracurricular": [ExtraService, "getExtracurricularsByUser"],
	"extra/award-honors": [ExtraService, "getAwardHonorsByUser"],
};

// Aliases: singular forms listed on the dashboard's Integration page, and
// "awardHonors", the only award path the previous URL-derived lookup could
// resolve (kept so existing clients don't break).
Object.assign(PUBLIC_ENTITIES, {
	"extra/interest": PUBLIC_ENTITIES["extra/interests"],
	"extra/language": PUBLIC_ENTITIES["extra/languages"],
	"extra/award-honor": PUBLIC_ENTITIES["extra/award-honors"],
	"extra/awardHonors": PUBLIC_ENTITIES["extra/award-honors"],
});

const PublicController = {
	async getEntityData(req, res) {
		const { module, entity } = req.params;
		const key = module ? `${module}/${entity}` : entity;
		const { user } = req;

		if (!entity) {
			return res.status(400).json({ message: "Entity not provided" });
		}

		// hasOwn: keep "__proto__", "constructor", etc. from matching
		const target = Object.hasOwn(PUBLIC_ENTITIES, key)
			? PUBLIC_ENTITIES[key]
			: null;

		if (!target) {
			return res.status(400).json({ message: `Unknown entity: ${key}` });
		}

		const [service, method] = target;

		try {
			const data = await service[method].call(service, user._id);
			return res.json({ data });
		} catch (err) {
			logger.error("Public", `Error fetching ${key} data`, err);
			return res.status(500).json({
				message: `Failed to fetch ${key} data`,
				error: err.message,
			});
		}
	},
};

module.exports = PublicController;
module.exports.PUBLIC_ENTITIES = PUBLIC_ENTITIES;
