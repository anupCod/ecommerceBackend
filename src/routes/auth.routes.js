import { Router } from "express";
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middlewares.js";
import { changeCurrentPassword, currentUserInfo, forgotPasswordMail, loginUser, logoutUser, refreshAccessToken, registerUser, resendVerificationEmail, resetForgotPassword, verifyEmail } from "../controllers/auth.controllers.js";
import { userForgotPasswordValidator, userLoginValidator, userRegisterValidator, userResetPasswordValidator } from "../validators/user.validators.js";
import { validate } from "../middlewares/validator.middlewares.js";
import { ROLES } from "../utils/constants.js";
import { forgotPasswordLimiter, loginLimiter, registerLimiter, resetVerificationMailLimiter } from "../middlewares/rateLimiter.middlewares.js";

const router = Router()

//routes
router.route('/register').post(
    registerLimiter,
    userRegisterValidator(),
    validate,
    registerUser
)
router.route('/create-admin').post(
    verifyJWT,
    authorizeRoles(ROLES.ADMIN),
    userRegisterValidator(),
    validate,
    registerUser
)
router.route('/login').post(
    loginLimiter,
    userLoginValidator(),
    validate,
    loginUser
)
router.route('/verify-email/:verificationToken').get(verifyEmail)
router.route('/refresh-token').post(refreshAccessToken)
router.route('/forgot-password').post(
    forgotPasswordLimiter,
    userForgotPasswordValidator(),
    validate,
    forgotPasswordMail
)
router.route('/reset-password/:resetToken').post(userResetPasswordValidator(),validate,resetForgotPassword)

//secure routes
router.route('/logout').post(verifyJWT,logoutUser)
router.route('/current-user').get(verifyJWT,currentUserInfo)
router.route('/resend-email-verification').post(
    resetVerificationMailLimiter,
    verifyJWT,
    resendVerificationEmail
)
router.route('/change-password').post(verifyJWT,changeCurrentPassword)

export default router