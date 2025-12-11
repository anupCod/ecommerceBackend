import rateLimit from "express-rate-limit";

export const loginLimiter = rateLimit({
    windowMs:10*60*1000, //10 minutes
    limit:5,
    message:`Too many login attempts... Try again later`,
    standardHeaders:true,
    legacyHeaders:true
})

export const registerLimiter = rateLimit({
    windowMs:60 * 60 *1000, // 1 hour
    limit:10,
    message:"Too many accounts created from this ip, try again later"
})

// Limit forgot password
export const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: "Too many password reset requests, try later.",
});

export const resetVerificationMailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: "Too many password reset requests, try later.",
});

export const fakePlaceOrderLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10,
  message: "Too much order placement in a minute, try later.",
});

export const paymentInitiateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 hour
  max: 5,
  message: "Preventing double charges, try later.",
});

