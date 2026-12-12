import { errors } from 'celebrate'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import 'dotenv/config'
import express, { json, urlencoded } from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import path from 'path'
import { BODY_LIMIT, DB_ADDRESS, ORIGIN_ALLOW, PORT } from './config'
import { csrfProtection, getCsrfToken } from './middlewares/csrf'
import errorHandler from './middlewares/error-handler'
import { csrfRateLimit, rateLimit } from './middlewares/rate-limit'
import sanitizeRequest from './middlewares/sanitize-request'
import serveStatic from './middlewares/serverStatic'
import routes from './routes'

const app = express()

// Бэкенд работает за nginx: IP посетителя берём из X-Forwarded-For,
// доверяя только одному прокси, чтобы адрес нельзя было подделать
app.set('trust proxy', 1)

const corsOptions = {
    origin: ORIGIN_ALLOW,
    credentials: true,
}

app.use(cors(corsOptions))
app.options('*', cors(corsOptions))
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }))

app.use(serveStatic(path.join(__dirname, 'public')))

app.use(cookieParser())
app.use(json({ limit: BODY_LIMIT }))
app.use(urlencoded({ extended: true, limit: BODY_LIMIT, parameterLimit: 50 }))
app.use(sanitizeRequest)

app.get('/auth/csrf-token', csrfRateLimit, getCsrfToken)
app.use(rateLimit)
app.use(csrfProtection)
app.use(routes)
app.use(errors())
app.use(errorHandler)

const bootstrap = async () => {
    try {
        await mongoose.connect(DB_ADDRESS)
        app.listen(PORT, () => console.log(`Сервер запущен на порту ${PORT}`))
    } catch (error) {
        console.error(error)
    }
}

bootstrap()
