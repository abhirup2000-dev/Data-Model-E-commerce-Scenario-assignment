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
}

module.exports = new userController();
