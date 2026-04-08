const express = require('express')
const router = express.Router()

const userOrderRoute = require('./userOrderRoute')
const productRoutes = require('./productsRoute')
const paymentRoutes = require('./paymentRoute')
//routes
router.use('/api', userOrderRoute)
router.use('/api', productRoutes)
router.use('/api', paymentRoutes)

module.exports = router