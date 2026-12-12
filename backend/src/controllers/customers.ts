import { NextFunction, Request, Response } from 'express'
import { QueryFilter } from 'mongoose'
import NotFoundError from '../errors/not-found-error'
import Order from '../models/order'
import User, { IUser } from '../models/user'
import {
    getDate,
    getNumber,
    getPagination,
    getSearchRegExp,
    getSort,
} from '../utils/query'

const sortableFields = [
    'createdAt',
    'name',
    'totalAmount',
    'orderCount',
    'lastOrderDate',
]

const addRange = (
    filters: Record<string, Record<string, unknown>>,
    field: string,
    operator: '$gte' | '$lte',
    value: unknown
) => {
    if (value === undefined) {
        return
    }
    filters[field] = { ...filters[field], [operator]: value }
}

const endOfDay = (date: Date | undefined) => {
    if (!date) {
        return undefined
    }
    date.setHours(23, 59, 59, 999)
    return date
}

// GET /customers?page=2&limit=5&sortField=totalAmount&sortOrder=desc&search=...
export const getCustomers = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { query } = req
        const { page, limit, skip } = getPagination(query)
        const ranges: Record<string, Record<string, unknown>> = {}

        addRange(
            ranges,
            'createdAt',
            '$gte',
            getDate(query.registrationDateFrom)
        )
        addRange(
            ranges,
            'createdAt',
            '$lte',
            endOfDay(getDate(query.registrationDateTo))
        )
        addRange(
            ranges,
            'lastOrderDate',
            '$gte',
            getDate(query.lastOrderDateFrom)
        )
        addRange(
            ranges,
            'lastOrderDate',
            '$lte',
            endOfDay(getDate(query.lastOrderDateTo))
        )
        addRange(
            ranges,
            'totalAmount',
            '$gte',
            getNumber(query.totalAmountFrom)
        )
        addRange(ranges, 'totalAmount', '$lte', getNumber(query.totalAmountTo))
        addRange(ranges, 'orderCount', '$gte', getNumber(query.orderCountFrom))
        addRange(ranges, 'orderCount', '$lte', getNumber(query.orderCountTo))

        const filters: QueryFilter<IUser> = { ...ranges }

        const searchRegex = getSearchRegExp(query.search)
        if (searchRegex) {
            const orders = await Order.find(
                { deliveryAddress: searchRegex },
                '_id'
            ).limit(1000)
            const orderIds = orders.map((order) => order._id)

            filters.$or = [
                { name: searchRegex },
                { lastOrder: { $in: orderIds } },
            ]
        }

        const sort = getSort(query.sortField, query.sortOrder, sortableFields)

        const users = await User.find(filters, null, {
            sort,
            skip,
            limit,
        }).populate([
            'orders',
            {
                path: 'lastOrder',
                populate: [{ path: 'products' }, { path: 'customer' }],
            },
        ])

        const totalUsers = await User.countDocuments(filters)
        const totalPages = Math.ceil(totalUsers / limit)

        res.status(200).json({
            customers: users,
            pagination: {
                totalUsers,
                totalPages,
                currentPage: page,
                pageSize: limit,
            },
        })
    } catch (error) {
        next(error)
    }
}

// GET /customers/:id
export const getCustomerById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await User.findById(req.params.id)
            .populate(['orders', 'lastOrder'])
            .orFail(
                () =>
                    new NotFoundError(
                        'Пользователь по заданному id отсутствует в базе'
                    )
            )
        res.status(200).json(user)
    } catch (error) {
        next(error)
    }
}

// PATCH /customers/:id — меняем только разрешённые поля
export const updateCustomer = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { name, phone, email } = req.body
        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            { name, phone, email },
            { returnDocument: 'after', runValidators: true }
        )
            .orFail(
                () =>
                    new NotFoundError(
                        'Пользователь по заданному id отсутствует в базе'
                    )
            )
            .populate(['orders', 'lastOrder'])
        res.status(200).json(updatedUser)
    } catch (error) {
        next(error)
    }
}

// DELETE /customers/:id
export const deleteCustomer = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const deletedUser = await User.findByIdAndDelete(req.params.id).orFail(
            () =>
                new NotFoundError(
                    'Пользователь по заданному id отсутствует в базе'
                )
        )
        res.status(200).json(deletedUser)
    } catch (error) {
        next(error)
    }
}
