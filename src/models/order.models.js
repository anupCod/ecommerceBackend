import mongoose,{Schema} from "mongoose";
import { Counter } from "./counter.models.js";


const orderItemSchema = new Schema({
    productId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Product",
        required:true
    },
    name:{
        type:String,
        trim:true,
        required:true
    },
    imageUrl: [
        {
            public_id: { type: String, required: true },
            url: { type: String, required: true }
        }
    ],
    unitPrice:{
        type:Number,
        required:true,
    },
    quantity:{
        type:Number,
        required:true,
        min:1
    },
    taxAmount: {          // tax per item
        type: Number,
        default: 0
    },
    totalPrice: {         // quantity * unitPrice (snapshot)
        type: Number,
        required: true
    }

})

const shippingSchema = new Schema({
    fullName:{
        type:String,
        required:true
    },
    phone:{
        type:String,
        required:true
    },
    address:{
        type:String,
        required:true
    },
    city:{
        type:String,
        required:true
    },
    country:{
        type:String,
        required:true
    },
    postalCode:{
        type:String,
        required:true
    },
    shippingFee:{
        type:Number,
        default:0
    }
})

const paymentSchema = new Schema({
    pidx:{
        type:String,
        default:""
    },
    provider:{                      //"cod","stripe","paypal"
        type:String,
        required:true
    },
    method:{                        //"card","cod","wallet"
        type:String,
        required:true
    },
    paymentStatus:{
        type:String,
        enum:["pending","paid","failed","refunded"],
        default:"pending"
    },
    fee:{
        type:Number,
        default:0
    },
    transactionId:{
        type:String,
    },
    paidAt:{
        type:Date,
    }
})

const orderSchema = new Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    orderNo:{
        type:String,
        unique:true
    },
    items:[orderItemSchema],
    shipping:shippingSchema,
    payment:paymentSchema,
    orderStatus:{
        type:String,
        enum:["pending","confirmed","processing","shipped","delivered","cancelled"],
        default:"pending"
    },
    currency:{
        type:String,
        default:"USD"
    },
    totalTax:{
        type:Number,
        default:0
    },
    shippingFee:{
        type:Number,
        default:0
    },
    discount:{
        type:Number,
        default:0
    },
    itemsTotal:{                 //subtotal for items
        type:Number,
        required:true,
    },
    totalAmount:{
        type:Number,
        required:true
    },
    totalItems:{
        type:Number,
        required:true
    },
    reservationExpiresAt:{
        type:Date,
        default:Date.now() + (15*60*1000)  //15 minutes
    }, //useful for pending payments,
    events:[
        {
            status:String,
            message:String,
            createdAt:{
                type:Date,
            }
        }
    ]
},{timestamps:true})

orderSchema.pre("save",async function(){
   if(this.isNew){
        const counter = await Counter.findOneAndUpdate(
            {prefix:"orderNo"},
            {
                $inc:
                {
                    seq:1
                }
            },
            {
                new:true,
                upsert:true
            }
        )

        this.orderNo = `ORD-${counter}-${Date.now()}`
   }
})

export const Order = mongoose.model("Order",orderSchema)