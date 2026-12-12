import { unlink } from 'fs'
import mongoose, { Document } from 'mongoose'
import { basename, join } from 'path'
import { UPLOAD } from '../config'

const imagesDir = join(__dirname, '../public', UPLOAD.dir)

export interface IFile {
    fileName: string
    originalName: string
}

export interface IProduct extends Document {
    title: string
    image: IFile
    category: string
    description: string
    price: number
}

const cardsSchema = new mongoose.Schema<IProduct>(
    {
        title: {
            type: String,
            unique: true,
            required: [true, 'Поле "title" должно быть заполнено'],
            minlength: [2, 'Минимальная длина поля "title" - 2'],
            maxlength: [30, 'Максимальная длина поля "title" - 30'],
        },
        image: {
            fileName: {
                type: String,
                required: [true, 'Поле "image.fileName" должно быть заполнено'],
            },
            originalName: String,
        },
        category: {
            type: String,
            required: [true, 'Поле "category" должно быть заполнено'],
        },
        description: {
            type: String,
        },
        price: {
            type: Number,
            default: null,
        },
    },
    { versionKey: false }
)

cardsSchema.index({ title: 'text' })

// Удаляем файл картинки товара. basename отрезает любые ../,
// поэтому удалить что-то за пределами папки с картинками нельзя.
const removeImage = (fileName: string | undefined) => {
    if (!fileName) {
        return
    }
    unlink(join(imagesDir, basename(fileName)), (err) => {
        if (err) {
            console.log(err.message)
        }
    })
}

// Перед заменой картинки удаляем старый файл, если картинка действительно новая
cardsSchema.pre('findOneAndUpdate', async function deleteOldImage() {
    const update = this.getUpdate() as { $set?: { image?: IFile } } | null
    const newImage = update?.$set?.image
    if (!newImage) {
        return
    }
    const docToUpdate = await this.model.findOne(this.getQuery())
    const oldFileName = docToUpdate?.image?.fileName
    if (oldFileName && basename(oldFileName) !== basename(newImage.fileName)) {
        removeImage(oldFileName)
    }
})

// После удаления товара удаляем и его картинку
cardsSchema.post('findOneAndDelete', async (doc: IProduct | null) => {
    removeImage(doc?.image?.fileName)
})

export default mongoose.model<IProduct>('product', cardsSchema)
