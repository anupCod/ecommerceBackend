import mongoose,{Schema} from "mongoose"

const productSchema = new Schema({
    name:{
        type:String,
        trim:true,
        required:true
    },
    description:{
        type:String,
        required:true,
        trim:true
    },
    imageUrl: [
        {
        public_id: { type: String, required: true },
        url: { type: String, required: true }
        }
    ],
    price:{
        type:Number,
        required:true,
    },
    stock:{
        type:Number,
        default:10
    },
    sku:{
        type:String,
        trim:true,
        index:true,
        required:true,
        uppercase:true,
    },
    ratings:{
        type:Number,
        default:0,
    }
},{timestamps:true})

export const Product = mongoose.model("Product",productSchema)