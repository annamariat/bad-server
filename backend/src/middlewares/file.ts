import crypto from 'crypto'
import { Express, Request } from 'express'
import { mkdirSync } from 'fs'
import multer, { FileFilterCallback } from 'multer'
import { join } from 'path'
import { UPLOAD } from '../config'
import BadRequestError from '../errors/bad-request-error'

type DestinationCallback = (error: Error | null, destination: string) => void
type FileNameCallback = (error: Error | null, filename: string) => void

// Разрешённые форматы и расширения, которые им даём.
// SVG не принимаем: внутри него может быть JavaScript (XSS).
export const allowedImageTypes: Record<string, string> = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/gif': '.gif',
    'image/webp': '.webp',
}

export const tempUploadDir = join(__dirname, '../public', UPLOAD.tempDir)

const storage = multer.diskStorage({
    destination: (
        _req: Request,
        _file: Express.Multer.File,
        cb: DestinationCallback
    ) => {
        mkdirSync(tempUploadDir, { recursive: true })
        cb(null, tempUploadDir)
    },

    // Имя файла придумывает сервер: оригинальное имя от пользователя
    // может содержать ../ и перезаписать чужие файлы
    filename: (
        _req: Request,
        file: Express.Multer.File,
        cb: FileNameCallback
    ) => {
        cb(null, `${crypto.randomUUID()}${allowedImageTypes[file.mimetype]}`)
    },
})

const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    if (!Object.hasOwn(allowedImageTypes, file.mimetype)) {
        return cb(new BadRequestError('Недопустимый тип файла'))
    }
    return cb(null, true)
}

export default multer({
    storage,
    fileFilter,
    limits: {
        fileSize: UPLOAD.maxFileSize,
        files: 1,
        fields: 5,
    },
})
