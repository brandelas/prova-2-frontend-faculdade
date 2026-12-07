import PictureService from '../../../Services/PictureService.js'
import { createController } from '../../../../utils/controller.js'

/** GET /me/picture: devolve o arquivo da foto (a view baixa com Axios responseType "blob"). */
export default createController(async function GetMyPictureController(request, response) {
    const { filePath, contentType } = await PictureService.locate(request.userId)

    response.set('Cache-Control', 'no-store')
    response.type(contentType)
    return response.sendFile(filePath)
})
