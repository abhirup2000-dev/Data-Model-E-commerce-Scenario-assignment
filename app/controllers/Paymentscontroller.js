const Payments = require("../models/payments");

class ProductController {
  async createPayment(req, res) {
    try {
      const { orderId, paymentMethod, amount, status } = req.body;

      //validation
      if (!orderId || !paymentMethod || !amount || !status) {
        return res.status(400).json({
          success: false,
          message: "All fields are required",
        });
      }

      // check if payment already exists for this order
      const existingPayment = await Payments.findOne({ orderId });

      if (existingPayment && existingPayment.status === "paid") {
        return res.status(400).json({
          success: false,
          message: "Order is already paid",
        });
      }

      //create product
      const paymentStatement = await Payments.create({
        orderId,
        paymentMethod,
        amount,
        status,
      });

      return res.status(201).json({
        success: true,
        message: "Product created successfully",
        paymentStatement,
      });
    } catch (err) {
      console.error("Create payment Error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }
}

module.exports = new ProductController();
