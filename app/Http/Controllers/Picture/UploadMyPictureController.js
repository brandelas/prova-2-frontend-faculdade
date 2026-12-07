import PictureService from '../../../Services/PictureService.js'
import { createController } from '../../../../utils/controller.js'
import { HttpError } from '../../../../utils/httpError.js'

/** POST /me/picture (multipart, campo "picture"): o arquivo já foi validado e gravado pelo UploadPictureMiddleware. */
export default createController(async function UploadMyPictureController(request, response) {
    if (!request.file) {
        throw new HttpError(422, 'Envie a imagem no campo "picture"')
    }

    return response.status(201).json(await PictureService.replace(request.userId, request.file.filename))
})
