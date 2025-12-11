import { Router } from "express";
import { createProduct, deleteProduct, getAllProduct, getProductDetail, searchProduct, updateProductDetails } from "../controllers/product.controllers.js";
import upload from "../middlewares/multer.middlewares.js";
import { productValidator } from "../validators/product.validators.js";
import { validate } from "../middlewares/validator.middlewares.js";
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middlewares.js";
import { ROLES } from "../utils/constants.js";

const router = Router()

router.route('/').post(
    verifyJWT,
    authorizeRoles(ROLES.ADMIN),
    upload.array("images"),
    productValidator(),
    validate,
    createProduct
)
router.route('/').get(getAllProduct)
router.route('/search').get(searchProduct)
router.route('/:id').get(getProductDetail)
router.route('/:productId').patch(
    verifyJWT,
    authorizeRoles(ROLES.ADMIN),
    upload.array("images"),
    updateProductDetails
)
router.route('/:productId').delete(
    verifyJWT,
    authorizeRoles(ROLES.ADMIN),
    deleteProduct
)


export default router