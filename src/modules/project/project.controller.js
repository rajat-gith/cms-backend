const ProjectService = require("./project.service");
const { sendError } = require("../../utils/httpError");

class ProjectController {
    static async addProject(req, res) {
        try {
            const data = { ...req.body, userId: req.user._id };
            const project = await ProjectService.addProject(data);
            res.status(201).json({ message: "Project created", data: project });
        } catch (err) {
            sendError(res, err, "Project", "Failed to create project");
        }
    }

    static async getProjects(req, res) {
        try {
            const projects = await ProjectService.getProjectsByUser(
                req.user._id
            );
            res.json(projects);
        } catch (err) {
            sendError(res, err, "Project", "Failed to get projects");
        }
    }

    static async updateProject(req, res) {
        try {
            const updated = await ProjectService.updateProject(
                req.params._id,
                req.user._id,
                req.body
            );
            res.json({ message: "Project updated", project: updated });
        } catch (err) {
            sendError(res, err, "Project", "Failed to update project");
        }
    }

    static async deleteProject(req, res) {
        try {
            await ProjectService.deleteProject(req.params._id, req.user._id);
            res.json({ message: "Project deleted" });
        } catch (err) {
            sendError(res, err, "Project", "Failed to delete project");
        }
    }
}

module.exports = ProjectController;
