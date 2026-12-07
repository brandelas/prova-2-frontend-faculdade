import AddressService from '../../../Services/AddressService.js'
import { createController } from '../../../../utils/controller.js'

/** GET /me/addresses/:id (endereço de outro usuário responde 404) */
export default createController(async function GetMyAddressController(request, response) {
    return response.json(await AddressService.findByUser(request.userId, request.params.id))
})
