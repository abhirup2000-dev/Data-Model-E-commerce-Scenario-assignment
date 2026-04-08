const Order = require("../models/order");
const OrderItem = require("../models/orderItems");
const User = require("../models/user");
const Payment = require("../models/payments");
const Products = require("../models/products");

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
      const data = await User.aggregate([
        {
          $lookup: {
            from: "orders",
            localField: "_id",
            foreignField: "userId",
            as: "orders",
          },
        },

        {
          $unwind: "$orders",
        },

        {
          $sort: {
            "orders.createdAt": -1, // latest first
          },
        },

        //latest order per user
        {
          $group: {
            _id: "$_id",
            name: { $first: "$name" },
            email: { $first: "$email" },
            city: { $first: "$city" },
            latestOrder: { $first: "$orders" },
          },
        },
      ]);

      return res.status(200).json({
        success: true,
        count: data.length,
        data,
      });
    } catch (err) {
      console.error("Latest order error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  //group
  async totalrevenueallorders(req, res) {
    try {
      const data = await Order.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: {
              $sum: "$totalAmount",
            },
          },
        },
      ]);

      return res.status(200).json({
        message: "Total revenue calculated successfully",
        data,
      });
    } catch (err) {}
  }

  async totalnumberofordersperuser(req, res) {
    try {
      const data = await User.aggregate([
        {
          $lookup: {
            from: "orders",
            localField: "_id",
            foreignField: "userId",
            as: "orders",
          },
        },

        {
          $project: {
            name: 1,
            email: 1,
            orders: { $size: "$orders" },
          },
        },
      ]);

      return res.status(200).json({
        message: "Total number of orders per user",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }
  async avgofordervaluesperuser(req, res) {
    try {
      const data = await User.aggregate([
        {
          $lookup: {
            from: "orders",
            localField: "_id",
            foreignField: "userId",
            as: "orders",
          },
        },

        {
          $project: {
            name: 1,
            email: 1,
            avgordervalue: { $avg: "$orders.totalAmount" },
          },
        },
      ]);

      return res.status(200).json({
        message: "Average order value per user",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }
  async maximumorderamount(req, res) {
    try {
      const data = await Order.aggregate([
        {
          $group: {
            _id: null,
            maxOrderAmount: { $max: "$totalAmount" },
          },
        },
      ]);

      return res.status(200).json({
        message: "Maximum order amount",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async ordersbystatusandcount(req, res) {
    try {
      const data = await Order.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]);

      return res.status(200).json({
        message: "Orders grouped by status",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async monthlyrevenue(req, res) {
    try {
      const data = await Order.aggregate([
        {
          $match: {
            status: "completed", //
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            totalRevenue: { $sum: "$totalAmount" },
          },
        },
        {
          $sort: {
            "_id.year": 1,
            "_id.month": 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Monthly revenue",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async top5usersontotalspending(req, res) {
    try {
      const data = await Order.aggregate([
        {
          $match: {
            status: "completed",
          },
        },
        {
          $group: {
            _id: "$userId",
            totalSpent: { $sum: "$totalAmount" },
          },
        },

        {
          $sort: { totalSpent: -1 },
        },

        {
          $limit: 5,
        },
      ]);

      return res.status(200).json({
        message: "Top 5 users based on total spending",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async productsSoldPerCategory(req, res) {
    try {
      const data = await OrderItem.aggregate([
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
        {
          $group: {
            _id: "$product.category",
            totalProductsSold: { $sum: "$quantity" },
          },
        },
        {
          $project: {
            _id: 0,
            category: "$_id",
            totalProductsSold: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Products sold per category",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async findDuplicateUsers(req, res) {
    try {
      const data = await User.aggregate([
        {
          $group: {
            _id: "$email", //group by email
            count: { $sum: 1 }, // count users
            users: { $push: "$$ROOT" }, // store duplicate docs
          },
        },
        {
          $match: {
            count: { $gt: 1 }, // only duplicates
          },
        },
      ]);

      return res.status(200).json({
        message: "Duplicate users based on email",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async totalQuantityPerProduct(req, res) {
    try {
      const data = await OrderItem.aggregate([
        {
          $group: {
            _id: "$productId",
            totalQuantitySold: { $sum: "$quantity" },
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        {
          $unwind: "$product",
        },
        {
          $project: {
            _id: 0,
            productId: "$_id",
            name: "$product.name", //product name added
            totalQuantitySold: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Total quantity sold per product with name",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async totalspendingperuser(req, res) {
    try {
      const data = await User.aggregate([
        {
          $lookup: {
            from: "orders", //orders collection
            localField: "_id",
            foreignField: "userId",
            as: "orders",
          },
        },
        {
          $unwind: {
            path: "$orders",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $match: {
            "orders.status": "completed", // only valid orders
          },
        },
        {
          $group: {
            _id: "$_id",
            name: { $first: "$name" },
            email: { $first: "$email" },
            totalSpending: { $sum: "$orders.totalAmount" },
          },
        },
      ]);

      return res.status(200).json({
        message: "Total spending per user",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async usersspentmorethan50k(req, res) {
    try {
      const data = await Order.aggregate([
        {
          $match: {
            status: "completed", // only valid orders
          },
        },
        {
          $group: {
            _id: "$userId",
            totalSpending: { $sum: "$totalAmount" },
          },
        },
        {
          $match: {
            totalSpending: { $gt: 50000 }, //filter users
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
            _id: 0,
            userId: "$_id",
            name: "$user.name",
            email: "$user.email",
            totalSpending: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Users who spent more than 50,000",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async topSellingProducts(req, res) {
    try {
      const data = await OrderItem.aggregate([
        //Join with orders (to filter completed)
        {
          $lookup: {
            from: "orders",
            localField: "orderId",
            foreignField: "_id",
            as: "order",
          },
        },
        { $unwind: "$order" },

        //Only completed orders
        {
          $match: {
            "order.status": "completed",
          },
        },

        // Group by product
        {
          $group: {
            _id: "$productId",
            totalSold: { $sum: "$quantity" },
          },
        },

        //Sort highest selling first
        {
          $sort: { totalSold: -1 },
        },

        //Top 5
        {
          $limit: 5,
        },

        //Join with product details
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },

        // Final output
        {
          $project: {
            _id: 0,
            productId: "$_id",
            name: "$product.name",
            category: "$product.category",
            totalSold: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Top selling products",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }
  async averageordervaluepercategory(req, res) {
    try {
      const data = await OrderItem.aggregate([
        // Join with orders
        {
          $lookup: {
            from: "orders",
            localField: "orderId",
            foreignField: "_id",
            as: "order",
          },
        },
        { $unwind: "$order" },

        // 🔹 Only completed orders
        {
          $match: {
            "order.status": "completed",
          },
        },

        // 🔹 Join with products
        {
          $lookup: {
            from: "products",
            localField: "productId",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },

        // Calculate order value per item
        {
          $addFields: {
            orderValue: { $multiply: ["$quantity", "$price"] },
          },
        },

        //Group by category
        {
          $group: {
            _id: "$product.category",
            avgOrderValue: { $avg: "$orderValue" },
          },
        },

        // output
        {
          $project: {
            _id: 0,
            category: "$_id",
            avgOrderValue: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Average order value per category",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async totalRevenuePerUser(req, res) {
    try {
      const data = await Order.aggregate([
        //Only completed orders (real revenue)
        {
          $match: {
            status: "completed",
          },
        },

        //Group by user
        {
          $group: {
            _id: "$userId",
            totalRevenue: { $sum: "$totalAmount" },
          },
        },

        // Join with users
        {
          $lookup: {
            from: "users", 
            localField: "_id",
            foreignField: "_id",
            as: "user",
          },
        },

        { $unwind: "$user" },

        //output
        {
          $project: {
            _id: 0,
            userId: "$_id",
            name: "$user.name",
            email: "$user.email",
            totalRevenue: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Total revenue per user",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async usersWithMoreThan3Orders(req, res) {
    try {
      const data = await Order.aggregate([
        //Group orders by user
        {
          $group: {
            _id: "$userId",
            totalOrders: { $sum: 1 }, //count orders
          },
        },

        //Filter users with > 3 orders
        {
          $match: {
            totalOrders: { $gt: 3 },
          },
        },

        //Join with user details
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user",
          },
        },

        { $unwind: "$user" },

        //Final output
        {
          $project: {
            _id: 0,
            userId: "$_id",
            name: "$user.name",
            email: "$user.email",
            totalOrders: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Users with more than 3 orders",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async dailyRevenueReport(req, res) {
    try {
      const data = await Order.aggregate([
        //Only completed orders
        {
          $match: { status: "completed" },
        },

        //Group by day
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
              day: { $dayOfMonth: "$createdAt" },
            },
            totalRevenue: { $sum: "$totalAmount" },
            ordersCount: { $sum: 1 }, // optional: count of orders
          },
        },

        {
          $project: {
            _id: 0,
            date: {
              $dateFromParts: {
                year: "$_id.year",
                month: "$_id.month",
                day: "$_id.day",
              },
            },
            totalRevenue: 1,
            ordersCount: 1,
          },
        },

        //Sort by date ascending
        {
          $sort: { date: 1 },
        },
      ]);

      return res.status(200).json({
        message: "Daily revenue report",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async totalPaidAmount(req, res) {
    try {
      const data = await Order.aggregate([
        //Join with payments
        {
          $lookup: {
            from: "payments",
            localField: "_id",
            foreignField: "orderId",
            as: "payments",
          },
        },

        //Flatten array
        { $unwind: "$payments" },

        //Only consider successful payments (if you have a status)
        {
          $match: {
            "payments.status": "paid",
          },
        },

        // Group to calculate total paid
        {
          $group: {
            _id: "$_id", // per order
            userId: { $first: "$userId" },
            totalPaidAmount: { $sum: "$payments.amount" },
          },
        },

        //Optional: join user details
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },

        // output
        {
          $project: {
            _id: 0,
            orderId: "$_id",
            userName: "$user.name",
            userEmail: "$user.email",
            totalPaidAmount: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Total paid amount per order",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async productsNeverOrdered(req, res) {
    try {
      const data = await Products.aggregate([
        //Join with orderitems
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "productId",
            as: "orderitems",
          },
        },

        // Keep only products with no orders
        {
          $match: {
            orderitems: { $size: 0 },
          },
        },

        //Select only needed fields
        {
          $project: {
            _id: 1,
            name: 1,
            category: 1,
            price: 1,
            stock: 1,
          },
        },
      ]);

      return res.status(200).json({
        message: "Products never ordered",
        data,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async dashboard(req, res) {
    try {
      const data = await User.aggregate([
        {
          $facet: {
            //Total users
            totalUsers: [{ $count: "count" }],

            //Total orders
            totalOrders: [
              {
                $lookup: {
                  from: "orders",
                  localField: "_id",
                  foreignField: "userId",
                  as: "orders",
                },
              },
              {
                $unwind: { path: "$orders", preserveNullAndEmptyArrays: true },
              },
              { $count: "count" },
            ],

            // Total revenue
            totalRevenue: [
              {
                $lookup: {
                  from: "orders",
                  localField: "_id",
                  foreignField: "userId",
                  as: "orders",
                },
              },
              {
                $unwind: "$orders",
              },
              {
                $match: {
                  "orders.status": "completed",
                },
              },
              {
                $group: {
                  _id: null,
                  totalRevenue: {
                    $sum: "$orders.totalAmount",
                  },
                },
              },
            ],

            //Top user by spending
            topUser: [
              {
                $lookup: {
                  from: "orders",
                  localField: "_id",
                  foreignField: "userId",
                  as: "orders",
                },
              },
              {
                $unwind: "$orders",
              },
              { $match: { "orders.status": "completed" } },
              {
                $group: {
                  _id: "$_id",
                  name: { $first: "$name" },
                  email: { $first: "$email" },
                  totalSpent: { $sum: "$orders.totalAmount" },
                },
              },
              { $sort: { totalSpent: -1 } },
              { $limit: 1 },
            ],
          },
        },
      ]);

      return res.status(200).json({
        message: "Dashboard data",
        data: data[0], // facet returns array with single element
      });
    } catch (err) {
      console.log(err);
    }
  }
}

module.exports = new userOrdersController();
