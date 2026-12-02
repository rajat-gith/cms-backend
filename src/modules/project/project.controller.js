const ProjectService = require("./project.service");
const logger = require("../../utils/logger");

class ProjectController {
    static async addProject(req, res) {
        try {
            const data = { ...req.body, userId: req.user._id };
            const project = await ProjectService.addProject(data);
            res.status(201).json({ message: "Project created", data: project });
        } catch (err) {
            logger.error("Project", "Error in addProject", err);
            res.status(500).json({
                message: "Failed to create project",
                error: err.message,
            });
        }
    }

    static async getProjects(req, res) {
        try {
            const projects = await ProjectService.getProjectsByUser(
                req.user._id
            );
            res.json(projects);
        } catch (err) {
            logger.error("Project", "Error in getProjects", err);
            res.status(500).json({
                message: "Failed to get projects",
                error: err.message,
            });
        }
    }

    static async updateProject(req, res) {
        try {
            const updated = await ProjectService.updateProject(
                req.params._id,
                req.body
            );
            res.json({ message: "Project updated", project: updated });
        } catch (err) {
            logger.error("Project", "Error in updateProject", err);
            res.status(500).json({
                message: "Failed to update project",
                error: err.message,
            });
        }
    }

    static async deleteProject(req, res) {
        try {
            await ProjectService.deleteProject(req.params._id);
            res.json({ message: "Project deleted" });
        } catch (err) {
            logger.error("Project", "Error in deleteProject", err);
            res.status(500).json({
                message: "Failed to delete project",
                error: err.message,
            });
        }
    }
}

module.exports = ProjectController;
