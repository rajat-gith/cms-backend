const pool = require("../../db/index");
const ProjectQueries = require("./project.queries");
const { resolvePeriod } = require("../../utils/validation");
const { badRequest, notFound } = require("../../utils/httpError");

/**
 * Checks the team size against the project type, using the stored value for
 * whichever of the two the request leaves out.
 */
const assertTeamSize = (updates, existing = {}) => {
	const teamSize = updates.teamSize ?? existing.teamSize;
	const projectType =
		updates.projectType ?? existing.projectType ?? "individual";

	if (teamSize === null || teamSize === undefined) return;
	if (!Number.isInteger(Number(teamSize)) || Number(teamSize) < 1) {
		throw badRequest("Team size must be a whole number of 1 or more");
	}
	if (projectType === "individual" && Number(teamSize) > 1) {
		throw badRequest("An individual project must have a team size of 1");
	}
};

/** Older rows hold the achievements list as one JSON string. */
const normalizeAchievements = (achievements) => {
	if (!achievements) return [];
	if (
		Array.isArray(achievements) &&
		achievements.length === 1 &&
		typeof achievements[0] === "string" &&
		achievements[0].startsWith("[") &&
		achievements[0].endsWith("]")
	) {
		try {
			return JSON.parse(achievements[0]);
		} catch (e) {
			// Not JSON after all, so keep it as is
		}
	}
	return achievements;
};

/** Shapes a project row, its team members and their links for the API. */
const formatProject = (row, members = [], links = []) => {
	const { startDate, endDate, isOngoing, ...project } = row;
	return {
		...project,
		achievements: normalizeAchievements(project.achievements),
		teamMembers: members.map((member) => ({
			name: member.name,
			linkedinURL: member.linkedinURL,
			twitterURL: member.twitterURL,
			otherLinks: links
				.filter((link) => link.teamMemberId === member.id)
				.map(({ platform, url }) => ({ platform, url })),
		})),
		duration: { startDate, endDate, isOngoing },
	};
};

const insertTeamMembers = async (client, projectId, teamMembers) => {
	if (!teamMembers?.length) return { members: [], links: [] };

	const { rows: members } = await client.query(
		ProjectQueries._insertTeamMembers(teamMembers.length),
		[
			projectId,
			...teamMembers.flatMap((member) => [
				member.name,
				member.linkedinURL || null,
				member.twitterURL || null,
			]),
		]
	);

	// RETURNING gives the rows back in VALUES order, so indexes line up
	const linkRows = teamMembers.flatMap((member, index) =>
		(member.otherLinks || []).map((link) => [
			members[index].id,
			link.platform,
			link.url,
		])
	);
	if (linkRows.length === 0) return { members, links: [] };

	const { rows: links } = await client.query(
		ProjectQueries._insertTeamMemberOtherLinks(linkRows.length),
		linkRows.flat()
	);
	return { members, links };
};

const fetchTeamMembers = async (db, projectIds) => {
	const { rows: members } = await db.query(
		ProjectQueries._getTeamMembersByProjects(),
		[projectIds]
	);
	if (members.length === 0) return { members, links: [] };

	const { rows: links } = await db.query(
		ProjectQueries._getTeamMemberOtherLinks(),
		[members.map((member) => member.id)]
	);
	return { members, links };
};

class ProjectService {
	static async addProject(data) {
		const {
			userId,
			title,
			description,
			technologies,
			role,
			teamSize,
			projectType,
			teamMembers,
			otherLinks,
			repositoryLink,
			liveDemoLink,
			achievements,
			duration,
		} = data;

		assertTeamSize(data);
		const { startDate, endDate, isOngoing } = resolvePeriod(duration);

		const client = await pool.connect();
		try {
			await client.query("BEGIN");

			const projectResult = await client.query(
				ProjectQueries._insertProject(),
				[
					userId,
					title,
					description,
					technologies || [],
					role,
					teamSize,
					projectType || "individual",
					JSON.stringify(otherLinks || []),
					repositoryLink,
					liveDemoLink,
					achievements || [],
					startDate,
					endDate,
					isOngoing,
				]
			);
			const project = projectResult.rows[0];

			const { members, links } = await insertTeamMembers(
				client,
				project.id,
				teamMembers
			);

			await client.query("COMMIT");
			return formatProject(project, members, links);
		} catch (error) {
			await client.query("ROLLBACK");
			throw error;
		} finally {
			client.release();
		}
	}

	static async getProjectsByUser(userId) {
		const { rows: projects } = await pool.query(
			ProjectQueries._getProjectsByUser(),
			[userId]
		);
		if (projects.length === 0) return [];

		const { members, links } = await fetchTeamMembers(
			pool,
			projects.map((project) => project.id)
		);
		return projects.map((project) =>
			formatProject(
				project,
				members.filter((member) => member.projectId === project.id),
				links
			)
		);
	}

	static async updateProject(projectId, userId, updates) {
		const {
			title,
			description,
			technologies,
			role,
			teamSize,
			projectType,
			teamMembers,
			otherLinks,
			repositoryLink,
			liveDemoLink,
			achievements,
			duration,
		} = updates;

		const existing = await pool.query(ProjectQueries._getProjectById(), [
			projectId,
			userId,
		]);
		if (existing.rows.length === 0) throw notFound("Project not found");

		if (teamSize !== undefined || projectType !== undefined) {
			assertTeamSize(updates, existing.rows[0]);
		}
		const { startDate, endDate, isOngoing } = resolvePeriod(
			duration,
			existing.rows[0]
		);

		const client = await pool.connect();
		try {
			await client.query("BEGIN");

			const projectResult = await client.query(
				ProjectQueries._updateProject(),
				[
					projectId,
					title ?? null,
					description ?? null,
					technologies ?? null,
					role ?? null,
					teamSize ?? null,
					projectType ?? null,
					otherLinks !== undefined
						? JSON.stringify(otherLinks)
						: null,
					repositoryLink ?? null,
					liveDemoLink ?? null,
					achievements ?? null,
					startDate,
					endDate,
					isOngoing,
					userId,
				]
			);
			if (projectResult.rows.length === 0) {
				throw notFound("Project not found");
			}

			let team;
			if (teamMembers !== undefined) {
				await client.query(
					ProjectQueries._deleteTeamMembersByProject(),
					[projectId]
				);
				team = await insertTeamMembers(client, projectId, teamMembers);
			} else {
				team = await fetchTeamMembers(client, [projectId]);
			}

			await client.query("COMMIT");
			return formatProject(
				projectResult.rows[0],
				team.members,
				team.links
			);
		} catch (error) {
			await client.query("ROLLBACK");
			throw error;
		} finally {
			client.release();
		}
	}

	static async deleteProject(projectId, userId) {
		const result = await pool.query(ProjectQueries._deleteProject(), [
			projectId,
			userId,
		]);
		if (result.rows.length === 0) throw notFound("Project not found");
		return result.rows[0];
	}
}

module.exports = ProjectService;
