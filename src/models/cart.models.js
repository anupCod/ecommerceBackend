import mongoose,{Schema} from "mongoose"

const cartSchema = new Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
        unique:true,
    },
    items:[
        {
            productId:
            {
                type:mongoose.Schema.Types.ObjectId,
                ref:"Product",
                required:true,
            },
            name:
            {
                type:String,
                trim:true,
            },
            price:
            {
                type:Number,
            },
            quantity:{
                type:Number,
                required:true,
                min:1
            }
        }
    ],
    totalPrice:{
        type:Number,
        default:0
    },
    totalQuantity:{
        type:Number,
        default:0
    }
},{timestamps:true})

cartSchema.pre("save", function(){
    this.totalQuantity = this.items.reduce((sum,item) => sum + item.quantity,0)
    this.totalPrice = this.items.reduce((sum,item) => sum + (item.price * item.quantity),0)
})

export const Cart = mongoose.model("Cart",cartSchema)