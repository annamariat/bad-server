import { ErrorRequestHandler } from 'express'
import { MulterError } from 'multer'

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    let statusCode = err.statusCode || err.status || 500
    let message =
        statusCode === 500 ? 'На сервере произошла ошибка' : err.message

    if (err instanceof MulterError) {
        statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400
        message =
            err.code === 'LIMIT_FILE_SIZE'
                ? 'Файл слишком большой'
                : 'Ошибка загрузки файла'
    } else if (err.type === 'entity.too.large') {
        message = 'Слишком большой запрос'
    } else if (err.type === 'entity.parse.failed') {
        message = 'Некорректный JSON'
    }

    if (statusCode === 500) {
        console.error(err)
    }

    res.status(statusCode).send({ message })
}

export default errorHandler
