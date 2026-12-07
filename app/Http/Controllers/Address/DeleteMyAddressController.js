import AddressService from '../../../Services/AddressService.js'
import { createController } from '../../../../utils/controller.js'

/** DELETE /me/addresses/:id */
export default createController(async function DeleteMyAddressController(request, response) {
    await AddressService.remove(request.userId, request.params.id)
    return response.status(204).end()
})
