import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middlewares.js";
import { addItemToCart, clearCart, deleteItemsFromCart, getItemsOfCart, updateItemsOnCart } from "../controllers/cart.controllers.js";

const router = Router()

router.route('/').get(verifyJWT,getItemsOfCart)
router.route('/add-items').post(verifyJWT,addItemToCart)
router.route('/clear').delete(verifyJWT,clearCart)
router.route('/update-item/:productId').put(verifyJWT,updateItemsOnCart)
router.route('/remove-item/:productId').delete(verifyJWT,deleteItemsFromCart)

export default router