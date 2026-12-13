import crypto from 'crypto'
import { NextFunction, Request, Response } from 'express'
import { CSRF } from '../config'
import ForbiddenError from '../errors/forbidden-error'

// Защита от CSRF по схеме «двойной отправки»:
// в httpOnly-куку кладём случайный секрет, а клиенту отдаём токен —
// подпись этого секрета. Чужой сайт не может прочитать ни куку, ни ответ
// (мешает CORS), поэтому не сможет подставить правильный заголовок.

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']
const SECRET_PATTERN = /^[a-f0-9]{64}$/

const signSecret = (secret: string) =>
    crypto.createHmac('sha256', CSRF.secret).update(secret).digest('hex')

const readSecret = (req: Request) => {
    const secret = req.cookies?.[CSRF.cookie.name]
    return typeof secret === 'string' && SECRET_PATTERN.test(secret)
        ? secret
        : null
}

// GET /auth/csrf-token
export const getCsrfToken = (req: Request, res: Response) => {
    let secret = readSecret(req)
    if (!secret) {
        secret = crypto.randomBytes(32).toString('hex')
        res.cookie(CSRF.cookie.name, secret, CSRF.cookie.options)
    }
    res.json({ csrfToken: signSecret(secret) })
}

export const csrfProtection = (
    req: Request,
    _res: Response,
    next: NextFunction
) => {
    if (SAFE_METHODS.includes(req.method)) {
        return next()
    }

    const secret = readSecret(req)
    const token = req.get(CSRF.header)

    if (!secret || typeof token !== 'string') {
        return next(new ForbiddenError('Отсутствует CSRF-токен'))
    }

    const expected = Buffer.from(signSecret(secret))
    const received = Buffer.from(token)

    if (
        expected.length !== received.length ||
        !crypto.timingSafeEqual(expected, received)
    ) {
        return next(new ForbiddenError('Неверный CSRF-токен'))
    }

    return next()
}
