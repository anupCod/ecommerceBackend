import { ApiError } from './api-error.js'
import { User } from '../models/auth.models.js'

export const generateAccessAndRefreshToken = async (userId) => {
    try {
        const user = await User.findById({_id:userId})
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({validateBeforeSave:false})
        return {accessToken,refreshToken}
    } catch(error) {
        throw new ApiError(
            500,
            "Something went wrong while generating tokens for authentication"
        )
    }
}