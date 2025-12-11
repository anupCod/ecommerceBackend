import { User } from "../models/auth.models.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken"

export const verifyJWT = asyncHandler(async (req,res,next) => {
    const token = req.cookies?.accessToken || req.header["Authorization"]?.replace("Bearer ","")
    if(!token){
        return res.status(409).json(
            new ApiError(409,"Token for authentication doesnt exist")
        )
    }

    //estimating decoded token for authenticated user details
    const decodedToken = jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)
    const user = await User.findById({_id:decodedToken?._id})

    if(!user){
        return res.status(400).json(
            new ApiError(400,"Invalid access token")
        )
    }

    req.user = user
    next()
})

export const authorizeRoles = (...roles) => {
    return asyncHandler(async (req,res,next) => {
        if(!roles.includes(req.user.role)){
            throw new ApiError(403,"Not authorized to access this role")
        }
        next()
    })
}