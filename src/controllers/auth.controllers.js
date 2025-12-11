import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { User } from "../models/auth.models.js";
import { forgotPasswordMailContent, sendMail, verificationMailGenContent } from "../utils/mailgen.js";
import { generateAccessAndRefreshToken } from "../utils/tokenGeneration.js";
import crypto from "node:crypto"
import jwt from "jsonwebtoken"


// controllers for registering user
export const registerUser = asyncHandler(async (req,res) => {
    const {username,email,password,role} = req.body 

    //checking required fields inputted or not
    if(!username || !email || !password){
        return res.status(400).json(
            new ApiError(400,"Required fields are missing")
        )
    }

    //checking email exists is unique or not
    const existedUser = await User.findOne({email})
    if(existedUser){
        return res.status(409).json(
            new ApiError(409,"Email already exists")
        )
    }

    //Restrict role assignment(strict to user)
    let assignedRole = role;
    if(role && role !=="user"){
        assignedRole = "user" //only admin can assign admin/supplier
    }

    //now create user with some credentials
    const user = await User.create({
        username,
        email,
        password,
        role:assignedRole,
        isEmailVerified:false
    })

    const {unhashedToken,hashedToken,expiryDate} = user.generateTemporaryToken()

    user.emailVerificationToken = hashedToken
    user.emailVerificationExpiry = expiryDate

    await user.save({validateBeforeSave:false})

    //now generate mailgen content for verification url
    await sendMail({
        email:user?.email,
        subject:"Please verify your email",
        mailgenContent:verificationMailGenContent({
            username:user?.username,
            verificationUrl:`${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`
        })
    })

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
    )

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                {
                    user:createdUser,
                },
                "User is registered successfully ✅"
            )
        )

})

//controllers for login user
export const loginUser = asyncHandler(async (req,res) => {
    const {email,password} = req.body
    if(!email || !password){
        return res.status(400).json(
            new ApiError(400,"Email and Password field is required for login")
        )
    }

    //check if email is registered or not
    const user = await User.findOne({email})

    if(!user){
        return res.status(400).json(
            new ApiError(
                400,
                "User with this email isnot registered"
            )
        )
    }

    //as email exist now check for password
    if(!user.isPasswordCorrect(password)){
        return res.status(400).json(
            new ApiError(
                400,
                "Invalid credentials! Try again later"
            )
        )
    }

    //check if email is verified
    if(!user.isEmailVerified){
        throw new ApiError(403,"Email isnot verified")
    }

    //generating tokens for login authentication
    const {accessToken,refreshToken} = await generateAccessAndRefreshToken(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -emailVerificationToken -emailVerificationExpiry")
    if(!loggedInUser){
        return res.status(400).json(
            new ApiError(
                400,
                "Something went wrong while selecting logged in user"
            )
        )
    }
    const options = {
        httpOnly:true,
        secure:true
    }

    return res
        .status(200)
        .cookie("accessToken",accessToken,options)
        .cookie("refreshToken",refreshToken,options)
        .json(
            new ApiResponse(
                200,
                {
                    loggedInUser
                },
                "User logged in successfully"
            )
        )
})

//controllers for logging out user successfully
export const logoutUser = asyncHandler(async (req,res) => {
    await User.findByIdAndUpdate(req.user._id,
        {
            $set:{refreshToken:""}
        },
        {
            new:true
        }
    )

    const options = {
        httpOnly:true,
        secure:true
    }

    return res
        .status(200)
        .clearCookie("accessToken",options)
        .clearCookie("refreshToken",options)
        .json(
            new ApiResponse(
                200,
                {},
                "User securely logged out successfully"
            )
        )
})

//controllers for getting current user info
export const currentUserInfo = asyncHandler(async (req,res) => {
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    user:req.user,
                },
                "Current user details fetched successfully"
            )
        )
})

//controllers for verifying email 
export const verifyEmail = asyncHandler(async (req,res) => {
    const { verificationToken } = req.params
    if(!verificationToken){
        return res.status(400).json(
            new ApiError(
                400,
                "Verification token is required for email verification"
            )
        )
    }

    //hashing verification token to fetch user info refrence to it
    const hashedToken = crypto.createHash("sha256").update(verificationToken).digest("hex")
    
    const user = await User.findOne({
        emailVerificationToken:hashedToken,
        emailVerificationExpiry:{$gt:Date.now()}
    })

    if(!user){
        return res
            .status(400)
            .json(
                new ApiError(
                    400,
                    "Email verification token expired or invalid"
                )
            )
    }

    user.isEmailVerified = true 
    user.emailVerificationToken = undefined 
    user.emailVerificationExpiry = undefined 

    await user.save({validateBeforeSave:false})

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    isEmailVerified:user.isEmailVerified
                },
                "Email is verified successfully"
            )
        )
})

//controllers for resending verification email
export const resendVerificationEmail = asyncHandler(async (req,res) => {
    const user = await User.findById({_id:req.user?._id})

    if(!user){
        return res
            .status(404)
            .json(
                new ApiError(
                    404,
                    "User not found"
                )
            )
    }

    //checking email is already approved or not
    if(user.isEmailVerified){
        return res
            .status(409)
            .json(
                new ApiError(
                    409,
                    "User's Email is already approved"
                )
            )
    }

    //For case email not verified and need to resend again
    const {unhashedToken,hashedToken,expiryDate} = user.generateTemporaryToken()

    user.emailVerificationToken = hashedToken 
    user.emailVerificationExpiry = expiryDate 

    await user.save({validateBeforeSave:false})

    await sendMail({
        email:user?.email,
        subject:"Please verify your email",
        mailgenContent:verificationMailGenContent({
            username:user?.username,
            verificationUrl:`${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`
        })
    })

    return res
        .status(200)
        .json(
            200,
            {},
            "Email Verification Url is resent"
        )
})

//controllers for refreshing access token through refresh token
export const refreshAccessToken = asyncHandler(async (req,res) => {
    const incomingRefreshToken = req.cookies?.refreshToken || req.body.refreshToken
    if(!incomingRefreshToken){
        return res.status(401).json(
            new ApiError(
                401,
                "Unauthorized request! Refresh token missing"
            )
        )
    }

    //estimating decoded token for authenticated user details
    const decodedToken = jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET)
    const user = await User.findById({_id:decodedToken?._id})

    if(!user || user.refreshToken !== incomingRefreshToken){
        return res.status(401).json(
            new ApiError(
                401,
                "Refresh token is expired or invalid"
            )
        )
    }
    const {accessToken,refreshToken:newRefreshToken} = await generateAccessAndRefreshToken(user?._id)

    user.refreshToken = newRefreshToken
    await user.save({validateBeforeSave:false})

    const options = {
        httpOnly:true,
        secure:true
    }

    return res
        .status(200)
        .cookie("accessToken",accessToken,options)
        .cookie("refreshToken",newRefreshToken,options)
        .json(
            new ApiResponse(
                200,
                {
                    accessToken,
                    refreshToken:newRefreshToken,
                },
                "Access Token is refreshed successfully"
            )
        )
})

//controllers for sending forgot Password
export const forgotPasswordMail = asyncHandler(async (req,res) => {
    const { email } = req.body
    if(!email){
        return res.status(400).json(
            new ApiError(
                400,
                "Email field is required"
            )
        )
    }

    const user = await User.findOne({email})
    if(!user){
        return res.status(404).json(
            new ApiError(
                404,
                "User with this email doesnt exists"
            )
        )
    }

    //setting for sending mail to user for recovering password
    const { unhashedToken, hashedToken, expiryDate } = user.generateTemporaryToken()

    user.forgotPasswordToken = hashedToken 
    user.forgotPasswordExpiry = expiryDate 

    await user.save({validateBeforeSave:false})

    await sendMail({
        email: user?.email,
        subject:"Please reset your password",
        mailgenContent:forgotPasswordMailContent({
            username:user?.username,
            passwordResetUrl:`${process.env.FORGOT_PASSWORD_URL}/${unhashedToken}`
        })
    })

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Forgot password url mail is sent successfully"
            )
        )
})

//controllers for resetting my forgot password 
export const resetForgotPassword = asyncHandler(async (req,res) => {
    const { resetToken } = req.params
    const { newPassword } = req.body 

    if(!resetToken || !newPassword){
        return res.status(400).json(
            new ApiError(
                400,
                "Reset token and new Password field is required"
            )
        )
    }

    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex")
    const user = await User.findOne({
        forgotPasswordToken:hashedToken,
        forgotPasswordExpiry:{$gt:Date.now()}
    })

    if(!user){
        return res.status(404).json(
            new ApiError(
                404,
                "User not found"
            )
        )
    }

    user.password = newPassword
    user.forgotPasswordToken = undefined 
    user.forgotPasswordExpiry = undefined 

    await user.save({validateBeforeSave:false})

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Password has been reset successfully"
            )
        )
})

//controllers for changing current password
export const changeCurrentPassword = asyncHandler(async (req,res) => {
    const { currentPassword, newPassword } = req.body

    const user = await User.findById({_id:req.user?._id})
    if(!user){
        return res.status(404).json(
            new ApiError(
                404,
                "User not found"
            )
        )
    }

    const isPasswordCorrect = await user.isPasswordCorrect(currentPassword)
    if(!isPasswordCorrect){
        return res.status(400).json(
            new ApiError(
                400,
                "Invalid credentials, try again"
            )
        )
    }

    user.password = newPassword
    await user.save({validateBeforeSave:false})

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Current password is changed successfully"
            )
        )
})