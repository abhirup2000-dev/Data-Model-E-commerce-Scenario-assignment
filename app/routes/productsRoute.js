const express = require('express')
const productController = require('../controllers/ProductsController')

const router = express.Router()


router.post('/products-create', productController.createProducts)
router.get('/products', productController.getAllProducts)


module.exports = router