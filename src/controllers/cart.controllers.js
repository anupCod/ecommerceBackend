import { Cart } from "../models/cart.models.js";
import { Product } from "../models/product.models.js";
import { ApiError } from "../utils/api-error.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { redis } from "../utils/redis.js";

export const addItemToCart = asyncHandler(async (req,res) => {
    const userId = req.user?._id  //<- logged-in User
    const {productId,quantity=1} = req.body 

    if(!productId){
        throw new ApiError(400,"Product id don't exists")
    }

    //checking and fetching product
    const product = await Product.findById(productId)
    if(!product){
        throw new ApiError(400,"Product doesnot found")
    }
    if(quantity > product.stock){
        throw new ApiError(400,"Product is out of stock")
    }

    //fetching cart for that loggedin user
    let cart = await Cart.findOne({userId})
    if(!cart){
        cart = new Cart({userId,items:[]})
    }

    // checking whether product already existed on cart or not
    const existingProduct = cart.items.find(
        (item) => item.productId.toString() === productId
    )

    if(existingProduct){
        existingProduct.quantity += quantity
        if(existingProduct.quantity > product.stock){
            throw new ApiError(400,"Not enough stock available")
        }
    }else{
        cart.items.push({
            productId:product._id,
            quantity
        })
    }

    await cart.save()

    //clear cache after  update 
    await redis.del(`cart:${userId}`)

    return res  
        .status(200)
        .json(
            new ApiResponse(
                200,
                cart,
                "Items added to cart"
            )
        )
})

export const getItemsOfCart = asyncHandler(async (req,res) => {
    const userId = req.user?._id
    const cacheKey = `cart:${userId}`
    const cached = await redis.get(cacheKey)
    if(cached){
        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    fromCache:true,
                    cart:JSON.parse(cached),
                },
                "Cart fetched from cache successfully"
            )
        )
    }

    let cart = await Cart.findOne({userId}).populate("items.productId")

    if(!cart){
        cart = await Cart.create({userId,items:[]})
    }

    // Store in cache (TTL: 30 min)
    await redis.set(cacheKey, JSON.stringify(cart), { EX: 1800 });

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    fromCache:false,
                    cart
                },
                "Cart Items fetched successfully"
            )
        )
})

export const updateItemsOnCart = asyncHandler(async (req,res) => {
    const userId = req.user?._id
    const {productId} = req.params
    const { quantity } = req.body

    if(!productId){
        throw new ApiError(400,"Product Id is required")
    }
    if(!quantity || quantity<1){
        throw new ApiError(400,"Quantity should at least be 1")
    }

    const product = await Product.findById(productId)
    if(!product){
        throw new ApiError(400,"Product not found")
    }
    if(quantity>product.stock){
        throw new ApiError(400,"Not enough stock available")
    }

    let cart = await Cart.findOne({userId})
    if(!cart){
        cart = await Cart.create({userId,items:[]})
    }

    //check if product already existed in cart
    const existingItemIndex = cart.items.findIndex(
        (item) => item.productId.toString() === productId
    )

    if(existingItemIndex !== -1){
        cart.items[existingItemIndex].quantity = quantity
    }else{
        cart.items.push({
            productId,
            quantity
        })
    }

    await cart.save()
    await redis.del(`cart:${userId}`)

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                cart,
                "Cart updated successfully"
            )
        )
})

export const deleteItemsFromCart = asyncHandler(async (req,res) => {
    const userId = req.user?._id
    const {productId} = req.params

    if(!productId){
        throw new ApiError(400,"Product Id is required")
    }

    const cart = await Cart.findOne({userId})
    if(!cart){
        throw new ApiError(400,"Cart not found")
    }

    const updatedItems = cart.items.filter(
        (item) => item.productId.toString() !== productId 
    )

    if(updatedItems.length === cart.items.length){
        throw new ApiError(404,"No Product was removed")
    }

    cart.items = updatedItems
    await cart.save()
    await redis.del(`cart:${userId}`)

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                cart,
                "Product removed from cart successfully"
            )
        )
})

export const clearCart = asyncHandler(async (req,res) => {
    const userId = req.user?._id

    const cart = await Cart.findOne({userId})
    if(!cart){
        throw new ApiError(404,"Cart not found")
    }

    cart.items = []
    await cart.save()
    await redis.del(`cart:${userId}`)

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                cart,
                "All items cleared from cart successfully"
            )
        )
})