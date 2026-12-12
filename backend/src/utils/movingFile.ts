import { existsSync, mkdirSync, renameSync } from 'fs'
import { basename, join } from 'path'
import BadRequestError from '../errors/bad-request-error'

// Переносит загруженную картинку из временной папки в постоянную.
// basename отрезает любые ../ — выйти за пределы папок нельзя.
function movingFile(imagePath: string, from: string, to: string) {
    const fileName = basename(imagePath)
    const imagePathTemp = join(from, fileName)
    const imagePathPermanent = join(to, fileName)

    mkdirSync(to, { recursive: true })

    if (existsSync(imagePathTemp)) {
        renameSync(imagePathTemp, imagePathPermanent)
        return
    }

    // Картинка уже лежит на месте (товар сохранили без новой картинки)
    if (!existsSync(imagePathPermanent)) {
        throw new BadRequestError('Файл изображения не найден')
    }
}

export default movingFile
