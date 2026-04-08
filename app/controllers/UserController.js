const User = require("../models/user");

class userController {
  async createUser(req, res) {
    try {
      const { name, email, city } = req.body;

      if (!name || !email || !city) {
        return res.status(400).json({
          success: false,
          message: "All fields are required",
        });
      }

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "User already exists",
        });
      }

      const userData = await User.create({ name, email, city });

      return res.status(201).json({
        success: true,
        message: "user created successfully",
        data: userData,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  async getAllUsers(req, res) {
    try {
      const Users = await User.find();

      if (!Users) {
        return res.status(400).json({
          success: false,
          message: "No User found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "All Users fetched successfully",
        length: Users.length,
        Users,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  }

  
  async getAllBlogsWithAuthor(req, res) {
    try {
      const lookupQuery = [
        //Join author
        {
          $lookup: {
            from: "authors",
            localField: "author",
            foreignField: "_id",
            as: "author",
          },
        },
        { $unwind: "$author" },

        //Join comments for each blog
        {
          $lookup: {
            from: "comments",
            localField: "_id",
            foreignField: "blogId",
            as: "comments",
          },
        },

        //Group by author
        {
          $group: {
            _id: "$author._id",
            authorName: { $first: "$author.authorName" },
            blogs: {
              $push: {
                _id: "$_id",
                title: "$title",
                content: "$content",
                image: "$image",
                comments: {
                  $map: {
                    input: "$comments",
                    as: "comment",
                    in: {
                      _id: "$$comment._id",
                      name: "$$comment.userName",
                      comment: "$$comment.comment",
                    },
                  },
                }, //added comments here
              },
            },
          },
        },
        {
          $project: {
            authorId: "$_id",
            authorName: 1,
            blogs: 1,
          },
        },
      ];

      const blogs = await Blog.aggregate(lookupQuery);

      if (blogs.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No blogs found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "All blogs with comments fetched successfully",
        length: blogs.length,
        data: blogs,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  }

  async getAuthorBlogs(req, res) {
    try {
      const { authorName } = req.body;

      const lookupQuery = [
        {
          $lookup: {
            from: "authors",
            localField: "author",
            foreignField: "_id",
            as: "author",
          },
        },
        {
          $unwind: "$author",
        },
        {
          $match: {
            "author.authorName": authorName,
          },
        },
        {
          $group: {
            _id: "$author._id",
            authorName: { $first: "$author.authorName" },
            blogs: {
              $push: {
                _id: "$_id",
                title: "$title",
                content: "$content",
                image: "$image",
              },
            },
          },
        },
      ];

      const blogs = await Blog.aggregate(lookupQuery);

      if (!blogs || blogs.length === 0) {
        return res.status(400).json({
          success: false,
          message: "No blogs found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "All blogs fetched successfully",
        length: blogs.length,
        data: blogs,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  }
}

module.exports = new userController();
