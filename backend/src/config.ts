import { CookieOptions } from 'express'
import ms from 'ms'

const isProduction = process.env.NODE_ENV === 'production'

const toPositiveNumber = (value: string | undefined, fallback: number) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export const { PORT = '3000' } = process.env
export const { DB_ADDRESS = 'mongodb://127.0.0.1:27017/weblarek' } = process.env
export const { ORIGIN_ALLOW = 'http://localhost:5173' } = process.env

export const ACCESS_TOKEN = {
    secret: process.env.AUTH_ACCESS_TOKEN_SECRET || 'secret-dev',
    expiry: process.env.AUTH_ACCESS_TOKEN_EXPIRY || '10m',
}

export const REFRESH_TOKEN = {
    secret: process.env.AUTH_REFRESH_TOKEN_SECRET || 'secret-dev-refresh',
    expiry: process.env.AUTH_REFRESH_TOKEN_EXPIRY || '7d',
    cookie: {
        name: 'refreshToken',
        options: {
            httpOnly: true,
            sameSite: 'lax',
            secure: isProduction,
            maxAge: ms(process.env.AUTH_REFRESH_TOKEN_EXPIRY || '7d'),
            path: '/',
        } as CookieOptions,
    },
}

export const CSRF = {
    secret: process.env.CSRF_SECRET || 'csrf-secret-dev',
    header: 'x-csrf-token',
    cookie: {
        name: '_csrf',
        options: {
            httpOnly: true,
            sameSite: 'strict',
            secure: isProduction,
            path: '/',
        } as CookieOptions,
    },
}

// Ограничение частоты запросов с одного IP: не больше points запросов
// за duration секунд, после превышения адрес блокируется на blockDuration секунд
export const RATE_LIMIT = {
    enabled: process.env.RATE_LIMITED !== 'false',
    points: toPositiveNumber(process.env.RATE_LIMIT_POINTS, 100),
    duration: toPositiveNumber(process.env.RATE_LIMIT_DURATION, 60),
    blockDuration: toPositiveNumber(process.env.RATE_LIMIT_BLOCK, 60),
}

export const UPLOAD = {
    tempDir: process.env.UPLOAD_PATH_TEMP || 'temp',
    dir: process.env.UPLOAD_PATH || 'images',
    minFileSize: 2 * 1024,
    maxFileSize: 10 * 1024 * 1024,
}

export const PAGINATION_MAX_LIMIT = 10

export const BODY_LIMIT = '10kb'
