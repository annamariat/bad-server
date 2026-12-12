import { NextFunction, Request, Response } from 'express'
import BadRequestError from '../errors/bad-request-error'

// Защита от NoSQL-инъекций: ключи вида $where, $expr, $function или a.b
// превращают обычное значение в оператор MongoDB. Такие запросы отклоняем.

const MAX_DEPTH = 5

const hasOperatorKeys = (value: unknown, depth = 0): boolean => {
    if (depth > MAX_DEPTH) {
        return true
    }
    if (Array.isArray(value)) {
        return value.some((item) => hasOperatorKeys(item, depth + 1))
    }
    if (value !== null && typeof value === 'object') {
        return Object.entries(value).some(
            ([key, nested]) =>
                key.startsWith('$') ||
                key.includes('.') ||
                hasOperatorKeys(nested, depth + 1)
        )
    }
    return false
}

const sanitizeRequest = (req: Request, _res: Response, next: NextFunction) => {
    if (
        hasOperatorKeys(req.query) ||
        hasOperatorKeys(req.body) ||
        hasOperatorKeys(req.params)
    ) {
        return next(new BadRequestError('Недопустимые параметры запроса'))
    }
    return next()
}

export default sanitizeRequest
