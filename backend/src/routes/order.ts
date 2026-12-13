import { Router } from 'express'
import {
    createOrder,
    deleteOrder,
    getOrderByNumber,
    getOrderCurrentUserByNumber,
    getOrders,
    getOrdersCurrentUser,
    updateOrder,
} from '../controllers/order'
import auth, { roleGuardMiddleware } from '../middlewares/auth'
import {
    validateIdParam,
    validateOrderBody,
    validateOrderNumberParam,
    validateOrderStatusBody,
} from '../middlewares/validations'
import { Role } from '../models/user'

const orderRouter = Router()
const adminOnly = roleGuardMiddleware(Role.Admin)

orderRouter.post('/', auth, validateOrderBody, createOrder)
orderRouter.get('/all', auth, adminOnly, getOrders)
orderRouter.get('/all/me', auth, getOrdersCurrentUser)
orderRouter.get(
    '/me/:orderNumber',
    auth,
    validateOrderNumberParam,
    getOrderCurrentUserByNumber
)
orderRouter.get(
    '/:orderNumber',
    auth,
    adminOnly,
    validateOrderNumberParam,
    getOrderByNumber
)
orderRouter.patch(
    '/:orderNumber',
    auth,
    adminOnly,
    validateOrderNumberParam,
    validateOrderStatusBody,
    updateOrder
)
orderRouter.delete('/:id', auth, adminOnly, validateIdParam, deleteOrder)

export default orderRouter
