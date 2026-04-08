const Product = require("../models/products");

class ProductController {
  async createProducts(req, res) {
    try {
      const { name, category, price, stock } = req.body;

      //validation
      if (!name || !category || price == null || stock == null) {
        return res.status(400).json({
          success: false,
          message: "All fields are required",
        });
      }

      //check existing product
      const existingProduct = await Product.findOne({
        name: name.trim(),
        category: category.trim(),
      });

      if (existingProduct) {
        return res.status(409).json({
          success: false,
          message: "Product already exists",
        });
      }

      //create product
      const product = await Product.create({
        name: name.trim(),
        category: category.trim(),
        price,
        stock,
      });

      return res.status(201).json({
        success: true,
        message: "Product created successfully",
        data: product,
      });
    } catch (err) {
      console.error("Create Product Error:", err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  async getAllProducts(req, res) {
      try {
        const Products = await Product.find();
  
        if (!Products) {
          return res.status(400).json({
            success: false,
            message: "No Products available",
          });
        }
  
        return res.status(200).json({
          success: true,
          message: "All Products fetched successfully",
          length: Products.length,
          Products,
        });
      } catch (err) {
        return res.status(500).json({
          success: false,
          message: err.message,
        });
      }
    }
}

module.exports = new ProductController();
