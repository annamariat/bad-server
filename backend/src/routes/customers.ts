import { Router } from 'express'
import {
    deleteCustomer,
    getCustomerById,
    getCustomers,
    updateCustomer,
} from '../controllers/customers'
import auth, { roleGuardMiddleware } from '../middlewares/auth'
import {
    validateIdParam,
    validateUserUpdateBody,
} from '../middlewares/validations'
import { Role } from '../models/user'

// Данные покупателей видит и меняет только администратор
const customerRouter = Router()

customerRouter.use(auth, roleGuardMiddleware(Role.Admin))

customerRouter.get('/', getCustomers)
customerRouter.get('/:id', validateIdParam, getCustomerById)
customerRouter.patch(
    '/:id',
    validateIdParam,
    validateUserUpdateBody,
    updateCustomer
)
customerRouter.delete('/:id', validateIdParam, deleteCustomer)

export default customerRouter
