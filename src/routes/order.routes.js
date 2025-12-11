import { Router } from "express";
import { createOrder, getAllOrders, getOwnOrder, getSingleOwnOrder, getSpecificOrder, updateOrderStatus } from "../controllers/order.controllers.js";
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middlewares.js";
import { ROLES } from "../utils/constants.js";
import { fakePlaceOrderLimiter } from "../middlewares/rateLimiter.middlewares.js";

const router = Router()

//controllers for authenticated orders
router.route('/place-order').post(verifyJWT,fakePlaceOrderLimiter,createOrder)
router.route('/myorders').get(verifyJWT,getOwnOrder)
router.route('/myorders/:id').get(verifyJWT,getSingleOwnOrder)

//controllers for admin
router.route('/').get(verifyJWT,authorizeRoles(ROLES.ADMIN),getAllOrders)
router.route('/:id').get(verifyJWT,authorizeRoles(ROLES.ADMIN),getSpecificOrder)
router.route('/:id/update-status').patch(verifyJWT,authorizeRoles(ROLES.ADMIN),updateOrderStatus)

export default router