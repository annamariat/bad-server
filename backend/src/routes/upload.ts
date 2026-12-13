import { Router } from 'express'
import { uploadFile } from '../controllers/upload'
import { roleGuardMiddleware } from '../middlewares/auth'
import fileMiddleware from '../middlewares/file'
import { Role } from '../models/user'

// Картинки загружает администратор, когда создаёт или редактирует товар
const uploadRouter = Router()
uploadRouter.post(
    '/',
    roleGuardMiddleware(Role.Admin),
    fileMiddleware.single('file'),
    uploadFile
)

export default uploadRouter
