import mongoose,{Schema} from "mongoose"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import crypto from "node:crypto"

const userSchema = new Schema({
    username:{
        type:String,
        trim:true,
        required:true,
    },
    email:{
        type:String,
        trim:true,
        lowercase:true,
        unique:true,
        required:true,
        index:true,
    },
    password:{
        type:String,
        required:[true,"Password field is required"],
    },
    role:{
        type:String,
        enum:["user","admin"],
        default:"user",
    },
    isEmailVerified:{
        type:Boolean,
        default:false,
    },
    refreshToken:{
        type:String,
    },
    forgotPasswordToken:{
        type:String,
    },
    forgotPasswordExpiry:{
        type:Date,
    },
    emailVerificationToken:{
        type:String,
    },
    emailVerificationExpiry:{
        type:Date,
    }
},
{
    timestamps:true,
})

//hashing password using pre hooks
userSchema.pre("save",async function(){
    if(!this.isModified("password")) return ;
    this.password = await bcrypt.hash(this.password,10)
})

//check password is valid or not
userSchema.methods.isPasswordCorrect = async function(password){
    await bcrypt.compare(password,this.password)
}

//generating required tokens
//1. access token
userSchema.methods.generateAccessToken = function(){
    return jwt.sign(
        {
            _id:this._id,
            username:this.username,
            email:this.email,
            role:this.role,
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn:process.env.ACCESS_TOKEN_EXPIRY,
        }
    )
}

//2.refresh token
userSchema.methods.generateRefreshToken = function(){
    return jwt.sign(
        {
            _id:this._id,
            username:this.username,
            email:this.email,
            role:this.role,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn:process.env.REFRESH_TOKEN_EXPIRY,
        }
    )
}

//3.temporarytoken
userSchema.methods.generateTemporaryToken = function(){
    const unhashedToken = crypto.randomBytes(20).toString("hex")  //unhashed token in hex value
    const hashedToken = crypto.createHash("sha256").update(unhashedToken).digest("hex") //create hashed token
    const expiryDate = Date.now() + (20 * 60 * 1000)  //expiry date is 20 minute

    return { unhashedToken, hashedToken, expiryDate }
}

export const User = mongoose.model("User",userSchema)