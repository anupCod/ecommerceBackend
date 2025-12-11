import {asyncHandler} from "../utils/asyncHandler.js"
import {ApiResponse} from "../utils/api-response.js"
import {ApiError} from "../utils/api-error.js"
import { Product } from "../models/product.models.js"
import { Order } from "../models/order.models.js"
import { redis } from "../utils/redis.js"
import { REDIS_FLUSH_MODES } from "redis"

//controllers for creating order
export const createOrder = asyncHandler(async (req,res) => {
    const {items,shipping,payment,currency,totalAmount,totalItems} = req.body
    
    if(!items || items.length === 0){
        throw new ApiError(400,"No order items found")
    }

    //validate stock availabilty
    for(const item of items){
        const product = await Product.findById(item.productId)
        if(!product){
            throw new ApiError(400, `Product not found:${item.name}`)
        }
        if(product.stock < item.quantity){
            throw new ApiError(400,`No enough stock for ${item.name}`)
        }
    }

    //creating order
    const order = await Order.create({
        userId:req.user?._id,
        items,
        shipping,
        payment,
        orderStatus:payment.method === "COD" ? "pending":"processing",
        currency,
        totalAmount,
        totalItems
    })

    if(!order){
        throw new ApiError(400,"Something went wrong while creating order")
    }

    await order.save()

    //clear user order cache
    await redis.del(`orders:user:${req.user._id}`)

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                order,
                "Order has been placed successfully"
            )
        )

})

//controllers for getting own order for authenticated users
export const getOwnOrder = asyncHandler(async (req,res) => {
    const userId = req.user?._id 
    if(!userId){
        throw new ApiError(409,"No Authenticated Users Found")
    }

    const cacheKey = `orders:user:${userId}`
    const cached = await redis.get(cacheKey)
    if(cached){
        return res.status(200).json(
            new ApiResponse(
                200,
                JSON.parse(cached),
                "Users order fetched successfully"
            )
        )
    }

    const orders = await Order.findById(userId).sort({createdAt:-1})
    if(!orders){
        return res.status(200).json(
            new ApiResponse(
                200,
                [],
                "No orders found"
            )
        )
    }
    await redis.set(cacheKey,JSON.stringify(orders),{EX:3600})
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                orders,
                `Order list of ${req.user?.username} fetched successfully`
            )
        )
})

//controllers for getting details of single order if own by user
export const getSingleOwnOrder = asyncHandler(async (req,res) => {
    const orderId = req.params.id
    if (!orderId) throw new ApiError(400, "Order ID is required");

    const cacheKey = `order:user:${req.user._id}:${orderId}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
        return res.status(200).json(
            new ApiResponse(200, JSON.parse(cached), "Order fetched from cache")
        );
    }

    const order = await Order.findById(orderId)
    if(!order){
        throw new ApiError(400,"Order not found")
    }

    if(order.userId !== req.user?._id){
        throw new ApiError(409,"Not authorized access")
    }

    await redis.set(cacheKey,JSON.stringify(order),{EX:3600})
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                order,
                "Specific order owned by user fetched successfully"
            )
        )
})

//controllers for admin to fetch order by orderId
export const getSpecificOrder = asyncHandler(async (req,res) => {
    const orderId = req.params.id 
    if(!orderId){
        throw new ApiError(400,"Order Id is required")
    }

    const order = await Order.findById(orderId).populate("userId","username email")
    if(!order){
        throw new ApiError(404,"Order not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                order,
                `Order of ${orderId} fetched Successfully`
            )
        )
})

//controllers  for updating order status by admin
export const updateOrderStatus = asyncHandler(async (req,res) => {
    const {status} = req.body 
    const orderId = req.params.id

    if(!status || !orderId){
        throw new ApiError(404,"Status field and orderId field is required")
    }

    const order = await Order.findById(orderId)
    if(!order){
        throw new ApiError(400,"Order not found")
    }

    order.orderStatus = status 

    //As we dont have payment integration method
    if(status === "processing" || order.payment.method !== "COD" ){
        order.payment.paymentStatus = "paid"
        order.payment.paidAt = Date.now()
    }

    //save event in an order timeline
    order.events.push({
        status,
        message:`Status updated to ${status}`
    })

    const updatedOrder = await order.save()
    return res
        .status(200)
        .json(
            200,
            updatedOrder,
            "Order status updated by admin successfully"
        )
})

//controllers for admin with purpose getting all orders with pagination and querying
export const getAllOrders = asyncHandler(async (req,res) => {
    //pagination only
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 12
    const skip = (page - 1) * limit

    //filter by orderStatus , userId
    const searchCondition = {}
    if(req.query.orderStatus){
        searchCondition.orderStatus = req.query.status
    }
    if(req.query.user){
        searchCondition.userId = req.query.user
    }

    //filtration by date ie. from and to
    if(req.query.from){
        searchCondition.createdAt.$gte = new Date(req.query.from)
    }
    if(req.query.to){
        searchCondition.createdAt.$lte = new Date(req.query.to)
    }
    
    //sorting
    const sortBy = req.query.sortBy || "createdAt"   //default sort by date
    const order = req.query.order === "asc" ? 1 : -1
    

    const totalOrders = await Order.countDocuments(searchCondition)

    //finding orders by pagination
    const orders = await Order.find()
                            .populate("userId","name email")
                            .sort({[sortBy]:order})
                            .skip(skip)
                            .limit(limit)
    
    if(!orders){
        throw new ApiError(404,"Orders not found")
    }

    return res
        .status(200)
        .json(
            200,
            {
                totalOrders,
                page,
                pages:Math.ceil(totalOrders/limit),
                orders
            },
            "Orders fetched successfully"
        )
})

//if we add payment gateway then go for 
//1. PUT /api/orders/:id/refund => process for 
//2. GET /api/orders/stats – Get analytics
