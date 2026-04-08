const express = require('express')
const userController = require('../controllers/UserController')

const userOrdersController = require('../controllers/OrdersController')
const router = express.Router()


router.post('/register/user', userController.createUser)
router.get('/users', userController.getAllUsers)

//place order
router.post('/order-item', userOrdersController.selectOrder)
router.post('/user/place-order', userOrdersController.placeOrder)

//Fetch all users with their orders
router.get('/user/with-orders', userOrdersController.getOrdersWithProducts)


//Get all orders with user details (name, email)
router.get('/order/with-users', userOrdersController.getOrdersWithUser)

//Find users who have placed at least one order
router.get('/users/with-orders', userOrdersController.usersWithAtLeastOneOrder)

//Find users who have never placed any order
router.get('/users/with-no-order', userOrdersController.usersWithNoOrders)

//Fetch orders along with their order items
router.get('/orders/with-items', userOrdersController.getOrdersWithItems)

//Get order details with product information
router.get('/orders/with-product', userOrdersController.getOrderDetailsWithProducts)

//fetch full order summery
router.get('/orders', userOrdersController.getFullOrderSummary)

//join orders with payment status
router.get('/orders/payment-status', userOrdersController.getOrdersWithPaymentStatus)

//Find orders where payment is not completed
router.get('/orders/payment-status/notcompleted', userOrdersController.getOrdersWithPaymentStatus)

//fetch order with latest order only
router.get('/latest-orders', userOrdersController.getUsersWithLatestOrder)



module.exports = router