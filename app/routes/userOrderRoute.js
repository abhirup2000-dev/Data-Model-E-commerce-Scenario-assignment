const express = require('express')
const userController = require('../controllers/UserController')

const userOrdersController = require('../controllers/OrdersController')
const router = express.Router()


router.post('/register/user', userController.createUser)
router.get('/users', userController.getAllUsers)

//place order
router.post('/order-item', userOrdersController.selectOrder)
router.post('/user/place-order', userOrdersController.placeOrder)

//1.Fetch all users with their orders
router.get('/user/with-orders', userOrdersController.getOrdersWithProducts)


//2.Get all orders with user details (name, email)
router.get('/order/with-users', userOrdersController.getOrdersWithUser)

//3.Find users who have placed at least one order
router.get('/users/with-orders', userOrdersController.usersWithAtLeastOneOrder)

//4.Find users who have never placed any order
router.get('/users/with-no-order', userOrdersController.usersWithNoOrders)

//5.Fetch orders along with their order items
router.get('/orders/with-items', userOrdersController.getOrdersWithItems)

//6.Get order details with product information
router.get('/orders/with-product', userOrdersController.getOrderDetailsWithProducts)

//7.fetch full order summery
router.get('/orders', userOrdersController.getFullOrderSummary)

//8.join orders with payment status
router.get('/orders/payment-status', userOrdersController.getOrdersWithPaymentStatus)

//9.Find orders where payment is not completed
router.get('/orders/payment-status/notcompleted', userOrdersController.getOrdersWithPaymentStatus)

//10.fetch order with latest order only
router.get('/latest-orders', userOrdersController.getUsersWithLatestOrder)


//11. Calculate total revenue from all orders.
router.get('/totalrevenueallorders',userOrdersController.totalrevenueallorders)

//12. Count total number of orders per user.
router.get('/totalnumberofordersperuser',userOrdersController.totalnumberofordersperuser)

//13.Find average order value per user.
router.get('/avgofordervaluesperuser',userOrdersController.avgofordervaluesperuser)

//14. Get maximum order amount
router.get('/maximumorderamount',userOrdersController.maximumorderamount)

//15.  Group orders by status and count them 
router.get('/ordersbystatusandcount',userOrdersController.ordersbystatusandcount)

//16. Calculate monthly revenue. [Revenue = sum of totalAmount grouped by month]
router.get('/monthlyrevenue',userOrdersController.monthlyrevenue)

//17. Find top 5 users based on total spending.
router.get('/top5usersontotalspending',userOrdersController.top5usersontotalspending)

//18.  Count products sold per category.
router.get('/productsSoldPerCategory',userOrdersController.productsSoldPerCategory)

//19.Find duplicate users based on email.
router.get('/findDuplicateUsers',userOrdersController.findDuplicateUsers)


//20.Get total quantity sold per product.
router.get('/totalQuantityPerProduct',userOrdersController.totalQuantityPerProduct)

//21. Join users and orders → calculate total spending per user.
router.get('/totalspendingperuser',userOrdersController.totalspendingperuser)

//22. Find users who spent more than ₹50,000.
router.get('/usersspentmorethan50k',userOrdersController.usersspentmorethan50k)

//23. Get top-selling products.
router.get('/topSellingProducts',userOrdersController.topSellingProducts)


//24. Find average order value per category.
router.get('/averageordervaluepercategory',userOrdersController.averageordervaluepercategory)

//25.Get total revenue per user with user details.
router.get('/totalRevenuePerUser',userOrdersController.totalRevenuePerUser)

//26. Find users who placed more than 3 orders.
router.get('/usersWithMoreThan3Orders',userOrdersController.usersWithMoreThan3Orders)

//27. Get daily revenue report.
router.get('/dailyRevenueReport',userOrdersController.dailyRevenueReport)

//28.Join orders + payments → calculate total paid amount.
router.get('/totalPaidAmount',userOrdersController.totalPaidAmount)


//29.Find products that were never ordered.
router.get('/productsNeverOrdered',userOrdersController.productsNeverOrdered)

//30. Build a dashboard using $facet:total users , total orders ,total revenue, top user 
router.get('/dashboard',userOrdersController.dashboard)



module.exports = router