import { NextFunction, Request, Response } from 'express'
import { unlink } from 'fs/promises'
import { constants } from 'http2'
import { basename } from 'path'
import sharp from 'sharp'
import { UPLOAD } from '../config'
import BadRequestError from '../errors/bad-request-error'

const allowedFormats = ['png', 'jpeg', 'gif', 'webp']
const MAX_IMAGE_SIDE = 10000

const removeFile = (path: string) => unlink(path).catch(() => undefined)

// Проверяем по содержимому, что файл действительно картинка:
// заголовок Content-Type клиент может подделать как угодно
const isValidImage = async (path: string) => {
    try {
        const { format, width, height } = await sharp(path).metadata()
        return (
            !!format &&
            allowedFormats.includes(format) &&
            !!width &&
            !!height &&
            width <= MAX_IMAGE_SIDE &&
            height <= MAX_IMAGE_SIDE
        )
    } catch {
        return false
    }
}

export const uploadFile = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (!req.file) {
        return next(new BadRequestError('Файл не загружен'))
    }
    const { path, size, filename, originalname } = req.file
    try {
        if (size < UPLOAD.minFileSize) {
            await removeFile(path)
            return next(new BadRequestError('Файл слишком маленький'))
        }

        if (!(await isValidImage(path))) {
            await removeFile(path)
            return next(new BadRequestError('Файл не является изображением'))
        }

        return res.status(constants.HTTP_STATUS_CREATED).send({
            fileName: `/${UPLOAD.dir}/${filename}`,
            originalName: basename(originalname).slice(0, 100),
        })
    } catch (error) {
        await removeFile(path)
        return next(error)
    }
}

export default {}
