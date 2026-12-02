const BlogService = require("./blog.service");
const logger = require("../../utils/logger");

const BlogController = {
	async createBlog(req, res) {
		try {
			const authorName = await BlogService.getUserName(req.user._id);
			const blog = await BlogService.createBlog({
				...req.body,
				author: {
					name: authorName || "Anonymous",
					userId: req.user._id,
				},
			});
			res.status(201).json({
				success: true,
				message: "Blog created successfully",
				data: blog,
			});
		} catch (err) {
			logger.error("Blog", "Error in createBlog", err);
			const msg = err.message;
			const status =
				msg === "User not found"
					? 404
					: msg.includes("already exists")
					? 409
					: 500;
			res.status(status).json({ success: false, message: msg });
		}
	},

	async getBlogs(req, res) {
		try {
			const blogs = await BlogService.getBlogsByUser(req.user._id);
			res.json({ success: true, count: blogs.length, data: blogs });
		} catch (err) {
			logger.error("Blog", "Error in getBlogs", err);
			res.status(500).json({ success: false, message: err.message });
		}
	},

	async getBlogById(req, res) {
		try {
			const blog = await BlogService.getBlogById(req.params._id);
			if (!blog)
				return res
					.status(404)
					.json({ success: false, message: "Blog not found" });
			if (blog.author.userId !== req.user._id && !blog.isPublished) {
				return res
					.status(403)
					.json({
						success: false,
						message: "Not authorized to view this blog",
					});
			}
			res.json({ success: true, data: blog });
		} catch (err) {
			logger.error("Blog", "Error in getBlogById", err);
			res.status(500).json({ success: false, message: err.message });
		}
	},

	async updateBlog(req, res) {
		try {
			const blog = await BlogService.getBlogById(req.params._id);
			if (!blog)
				return res
					.status(404)
					.json({ success: false, message: "Blog not found" });
			if (blog.author.userId !== req.user._id) {
				return res
					.status(403)
					.json({
						success: false,
						message: "Not authorized to update this blog",
					});
			}
			const updated = await BlogService.updateBlog(
				req.params._id,
				req.body
			);
			res.json({
				success: true,
				message: "Blog updated successfully",
				data: updated,
			});
		} catch (err) {
			logger.error("Blog", "Error in updateBlog", err);
			res.status(500).json({ success: false, message: err.message });
		}
	},

	async deleteBlog(req, res) {
		try {
			const blog = await BlogService.getBlogById(req.params._id);
			if (!blog)
				return res
					.status(404)
					.json({ success: false, message: "Blog not found" });
			if (blog.author.userId !== req.user._id) {
				return res
					.status(403)
					.json({
						success: false,
						message: "Not authorized to delete this blog",
					});
			}
			const result = await BlogService.deleteBlog(req.params._id);
			res.json({
				success: true,
				message: "Blog deleted successfully",
				data: result,
			});
		} catch (err) {
			logger.error("Blog", "Error in deleteBlog", err);
			res.status(500).json({ success: false, message: err.message });
		}
	},

	async searchBlogs(req, res) {
		try {
			const { q } = req.query;
			if (!q)
				return res
					.status(400)
					.json({
						success: false,
						message: "Search term is required",
					});
			const blogs = await BlogService.searchBlogs(q, req.user._id);
			res.json({
				success: true,
				searchTerm: q,
				count: blogs.length,
				data: blogs,
			});
		} catch (err) {
			logger.error("Blog", "Error in searchBlogs", err);
			res.status(500).json({ success: false, message: err.message });
		}
	},

	async getBlogStats(req, res) {
		try {
			const total = await BlogService.countUserBlogs(req.user._id);
			res.json({
				success: true,
				data: { totalBlogs: total, userId: req.user._id },
			});
		} catch (err) {
			logger.error("Blog", "Error in getBlogStats", err);
			res.status(500).json({ success: false, message: err.message });
		}
	},
};

module.exports = BlogController;
