const express = require('express')
const userController = require('../controllers/UserController')

const Paymentscontroller = require('../controllers/Paymentscontroller')

const router = express.Router()


router.post('/create/payment', Paymentscontroller.createPayment)



module.exports = router