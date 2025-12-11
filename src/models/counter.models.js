import mongoose,{Schema} from "mongoose"

const counterSchema = new Schema({
    prefix:{
        type:String,
    },
    seq:{
        type:Number,
        default:1000
    }
})

export const Counter = mongoose.model("Counter",counterSchema)