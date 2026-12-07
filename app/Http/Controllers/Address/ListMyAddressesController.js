import AddressService from '../../../Services/AddressService.js'
import { createController } from '../../../../utils/controller.js'

/** GET /me/addresses */
export default createController(async function ListMyAddressesController(request, response) {
    return response.json(await AddressService.listByUser(request.userId))
})
