import { Router } from "express";
import { getPaymentReceipt, initiatePaymentGateway, khaltiCallback, verifyKhaltiPayment } from "../controllers/payment.controllers.js";
import { paymentInitiateLimiter } from "../middlewares/rateLimiter.middlewares.js";

const router = Router()

router.route("/initiate").post(paymentInitiateLimiter,initiatePaymentGateway)
router.get("/callback", khaltiCallback);
router.get("/verify", verifyKhaltiPayment);
router.get("/:orderId/receipt", getPaymentReceipt)

export default router;