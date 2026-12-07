import AddressService from '../../../Services/AddressService.js'
import { createController } from '../../../../utils/controller.js'

/** POST /me/addresses: o dono é o usuário do token, nunca o corpo. */
export default createController(async function CreateMyAddressController(request, response) {
    return response.status(201).json(await AddressService.create(request.userId, request.body))
})
