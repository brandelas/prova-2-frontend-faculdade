import multer from 'multer'
import { ALLOWED_EXTENSIONS, PICTURES_PATH, isAllowedImage, pictureFileName } from '../../Services/PictureService.js'

const MAX_SIZE_BYTES = 5 * 1024 * 1024

/**
 * Recebe o multipart/form-data (campo "picture"), aceita só jpg, jpeg, png, gif e webp
 * e grava no volume (storage/users) com um nome gerado pelo servidor.
 */
const upload = multer({
    storage: multer.diskStorage({
        destination: PICTURES_PATH,
        filename: (request, file, done) => done(null, pictureFileName(request.userId, file.originalname))
    }),
    limits: { fileSize: MAX_SIZE_BYTES, files: 1 },
    fileFilter: (request, file, done) => {
        const isImageMime = String(file.mimetype).startsWith('image/')
        const isAccepted = isAllowedImage(file.originalname) && isImageMime

        if (!isAccepted) {
            return done(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'picture'))
        }

        return done(null, true)
    }
}).single('picture')

const MESSAGES = {
    LIMIT_FILE_SIZE: [413, 'A imagem pode ter no máximo 5 MB'],
    LIMIT_UNEXPECTED_FILE: [422, `Extensão inválida. Aceitas: ${ALLOWED_EXTENSIONS.join(', ')}`]
}

export default function UploadPictureMiddleware(request, response, next) {
    return upload(request, response, (error) => {
        if (!error) {
            return next()
        }

        const [status, message] = MESSAGES[error.code] ?? [400, 'Envio de arquivo inválido']
        return response.status(status).json({ error: message })
    })
}
