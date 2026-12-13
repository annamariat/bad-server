import { NextFunction, Request, Response } from 'express'
import { RateLimiterMemory, RateLimiterRes } from 'rate-limiter-flexible'
import { RATE_LIMIT } from '../config'
import TooManyRequestsError from '../errors/too-many-requests-error'

const createRateLimit = (points: number) => {
    const limiter = new RateLimiterMemory({
        points,
        duration: RATE_LIMIT.duration,
        blockDuration: RATE_LIMIT.blockDuration,
    })

    return async (req: Request, res: Response, next: NextFunction) => {
        if (!RATE_LIMIT.enabled) {
            return next()
        }
        try {
            await limiter.consume(req.ip || 'unknown')
            return next()
        } catch (error) {
            if (error instanceof RateLimiterRes) {
                res.set(
                    'Retry-After',
                    String(Math.ceil(error.msBeforeNext / 1000))
                )
                return next(
                    new TooManyRequestsError(
                        'Слишком много запросов, попробуйте позже'
                    )
                )
            }
            return next(error)
        }
    }
}

// Общий лимит на все запросы к API
export const rateLimit = createRateLimit(RATE_LIMIT.points)

// Получение CSRF-токена — служебный запрос перед каждым изменением данных,
// поэтому для него лимит мягче, но тоже есть
export const csrfRateLimit = createRateLimit(RATE_LIMIT.points * 10)
