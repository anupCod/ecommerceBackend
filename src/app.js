import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
const app = express()

//app configuration
app.use(express.json())
app.use(express.urlencoded({extended:true}))
app.use(express.static("public"))
app.use(cookieParser())

//cors configuration
app.use(cors({
    origin:process.env.CROSS_ORIGIN?.split(","),
    credentials:true,
    methods:["get","post","put","patch","delete","options"],
    allowedHeaders:['Content-Type','Authorization']
}))

//routes middleware used here at future purposes
import userRouter from "./routes/auth.routes.js"
import productRouter from "./routes/product.routes.js"
import cartRouter from "./routes/cart.routes.js"
import orderRouter from "./routes/order.routes.js"
import paymentRouter from "./routes/payment.routes.js"
app.use('/api/v1/users',userRouter)
app.use('/api/v1/products',productRouter)
app.use('/api/v1/cart',cartRouter)
app.use('/api/v1/orders',orderRouter)
app.use('/api/v1/payment',paymentRouter)

app.get('/',(req,res) => {
    return res.status(200).json({message:"Home page is opened"})
})

export default app