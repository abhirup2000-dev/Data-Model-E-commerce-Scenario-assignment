const Order = require("../models/order");
const OrderItem = require("../models/orderItems");
const User = require("../models/user");

class userOrdersController {
  async placeOrder(req, res) {
    try {
      const { userId, totalAmount } = req.body;

      // validation
      if (!userId || !totalAmount) {
        return res.status(400).json({
          success: false,
          message: "userId and totalAmount are required",
        });
      }

      // create order
      const order = await Order.create({
        userId,
        totalAmount,
      });

      return res.status(201).json({
        success: true,
        message: "Order placed successfully",
        data: order,
      });
    } catch (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  //choose products
  async selectOrder(req, res) {
    try {
      const { orderId, productId, quantity, price } = req.body;

      // validation
      if (!orderId || !productId || !quantity || !price) {
        return res.status(400).json({
          success: false,
          message: "orderId, productId, quantity and price are required",
        });
      }

      // create order item
      const orderItem = await OrderItem.create({
        orderId,
        productId,
        quantity,
        price,
      });

      return res.status(201).json({
        success: true,
        message: "Order item added successfully",
        data: orderItem,
      });
    } catch (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  //1 Fetch all users with their orders
  async getOrdersWithProducts(req, res) {
    try {
      const lookupQuery = [
        //Join user
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $unwind: "$user",
        },

        //Join order items
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "orderId",
            as: "orderItems",
          },
        },

        //Unwind items (needed to join products)
        {
          $unwind: {
            path: "$orderItems",
            preserveNullAndEmptyArrays: true,
          },
        },

        //Join products
        {
          $lookup: {
            from: "products",
            localField: "orderItems.productId",
            foreignField: "_id",
            as: "product",
          },
        },
        {
          $unwind: {
            path: "$product",
            preserveNullAndEmptyArrays: true,
          },
        },

        //Group
        {
          $group: {
            _id: "$user._id",
            userName: { $first: "$user.name" },
            email: { $first: "$user.email" },

            totalQuantity: {
              $sum: "$orderItems.quantity",
            },

            totalAmount: {
              $sum: {
                $multiply: ["$orderItems.quantity", "$orderItems.price"],
              },
            },

            orders: {
              $push: {
                orderId: "$orderItems.orderId",
                productName: "$product.name",
                quantity: "$orderItems.quantity",
                price: "$orderItems.price",
                total: {
                  $multiply: ["$orderItems.quantity", "$orderItems.price"],
                },
                status: "$status",
              },
            },
          },
        },
      ];

      const orders = await Order.aggregate(lookupQuery);

      return res.status(200).json({
        success: true,
        data: orders,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  }

  //2 Get all orders with user details
  async getOrdersWithUser(req, res) {
    try {
      const orders = await Order.aggregate([
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $unwind: "$user",
        },
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "orderId",
            as: "orderItems",
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "orderItems.productId",
            foreignField: "_id",
            as: "product",
          },
        },
        {
          $project: {
            _id: 1,
            totalAmount: 1,
            status: 1,
            createdAt: 1,

            user: {
              userName: "$user.name",
              email: "$user.email",
            },
          },
        },
      ]);

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No orders found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Orders fetched successfully",
        length: orders.length,
        data: orders,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  }

  //3 Find users who have placed at least one order
  async usersWithAtLeastOneOrder(req, res) {
    try {
      const users = await Order.aggregate([
        {
          $group: {
            _id: "$userId", // unique users who placed orders
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $unwind: "$user",
        },
        {
          $project: {
            _id: "$user._id",
            userName: "$user.name",
            email: "$user.email",
          },
        },
      ]);

      return res.status(200).json({
        success: true,
        data: users,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  }

  //4 find uses with no orders
  async usersWithNoOrders(req, res) {
    try {
      const users = await User.aggregate([
        {
          $lookup: {
            from: "orders", // collection name in MongoDB
            localField: "_id", // User._id
            foreignField: "userId", // Orders.userId
            as: "orders",
          },
        },
        {
          $match: {
            orders: { $size: 0 }, // users with no orders
          },
        },
        {
          $project: {
            orders: 0, // optional: hide empty orders array
          },
        },
      ]);

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No users found without orders",
        });
      }

      return res.status(200).json({
        success: true,
        count: users.length,
        users,
      });
    } catch (err) {
      console.error("Users with no orders error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  //5 fetch orders along with their order items
  async getOrdersWithItems(req, res) {
    try {
      const orders = await Order.aggregate([
        {
          $lookup: {
            from: "orderitems", // collection name for order items
            localField: "_id", // Order._id
            foreignField: "orderId", // OrderItems.orderId
            as: "items",
          },
        },
      ]);

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No orders found",
        });
      }

      return res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    } catch (err) {
      console.error("Orders with items error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  //6 Get order details with product information
  async getOrderDetailsWithProducts(req, res) {
    try {
      const orders = await Order.aggregate([
        {
          $lookup: {
            from: "orderitems",
            let: { orderId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ["$orderId", "$$orderId"] },
                },
              },
              {
                $lookup: {
                  from: "products",
                  localField: "productId",
                  foreignField: "_id",
                  as: "product",
                },
              },
              {
                $unwind: "$product",
              },
            ],
            as: "items",
          },
        },
      ]);

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No orders found",
        });
      }

      return res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    } catch (err) {
      console.error("Order details error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  //7 fetch fullorder summery
  async getFullOrderSummary(req, res) {
    try {
      const orders = await Order.aggregate([
        //Join User
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },

        //Join Order Items + Products
        {
          $lookup: {
            from: "orderitems",
            let: { orderId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ["$orderId", "$$orderId"] },
                },
              },
              {
                $lookup: {
                  from: "products",
                  localField: "productId",
                  foreignField: "_id",
                  as: "product",
                },
              },
              { $unwind: "$product" },

              // calculate item total
              {
                $addFields: {
                  itemTotal: {
                    $multiply: ["$quantity", "$product.price"],
                  },
                },
              },
            ],
            as: "items",
          },
        },

        // Calculate total order amount
        {
          $addFields: {
            totalAmount: { $sum: "$items.itemTotal" },
          },
        },

        // Clean response
        {
          $project: {
            "user.password": 0,
            "items.product.__v": 0,
          },
        },
      ]);

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No orders found",
        });
      }

      return res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    } catch (err) {
      console.error("Order summary error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  //8 Join orders with payments and show payment status
  async getOrdersWithPaymentStatus(req, res) {
    try {
      const orders = await Order.aggregate([
        {
          $lookup: {
            from: "payments", // payments collection
            localField: "_id", // Order._id
            foreignField: "orderId", // Payments.orderId
            as: "payment",
          },
        },
        {
          $unwind: {
            path: "$payment",
            preserveNullAndEmptyArrays: true, // keeps orders without payment
          },
        },
        {
          $addFields: {
            paymentStatus: {
              $ifNull: ["$payment.status", "pending"], // default if no payment
            },
          },
        },
        {
          $project: {
            payment: 0, // hide raw payment object (optional)
          },
        },
      ]);

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No orders found",
        });
      }

      return res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    } catch (err) {
      console.error("Orders with payment error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  //9 fetch orders whose payment not completed
  async getUnpaidOrders(req, res) {
    try {
      const orders = await Order.aggregate([
        {
          $lookup: {
            from: "payments",
            localField: "_id",
            foreignField: "orderId",
            as: "payment",
          },
        },
        {
          $unwind: {
            path: "$payment",
            preserveNullAndEmptyArrays: true, // include orders without payment
          },
        },
        {
          $match: {
            $or: [
              { payment: { $eq: null } }, // no payment
              { "payment.status": { $ne: "paid" } }, // not paid
            ],
          },
        },
        {
          $addFields: {
            paymentStatus: {
              $ifNull: ["$payment.status", "pending"],
            },
          },
        },
        {
          $project: {
            payment: 0,
          },
        },
      ]);

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No unpaid orders found",
        });
      }

      return res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    } catch (err) {
      console.error("Unpaid orders error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  //10 Fetch users with their latest order only
  async getUsersWithLatestOrder(req, res) {
    try {
      const users = await User.aggregate([
        {
          $lookup: {
            from: "orders",
            let: { userId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ["$userId", "$$userId"] },
                },
              },
              {
                $sort: { createdAt: -1 }, // latest first
              },
              {
                $limit: 1, // only latest order
              },
            ],
            as: "latestOrder",
          },
        },
        {
          $unwind: {
            path: "$latestOrder",
            preserveNullAndEmptyArrays: true, // include users with no orders
          },
        },
      ]);

      return res.status(200).json({
        success: true,
        count: users.length,
        users,
      });
    } catch (err) {
      console.error("Latest order error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }
}

module.exports = new userOrdersController();
