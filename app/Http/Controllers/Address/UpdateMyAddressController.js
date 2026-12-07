import AddressService from '../../../Services/AddressService.js'
import { createController } from '../../../../utils/controller.js'

/** PUT /me/addresses/:id */
export default createController(async function UpdateMyAddressController(request, response) {
    return response.json(await AddressService.update(request.userId, request.params.id, request.body))
})
