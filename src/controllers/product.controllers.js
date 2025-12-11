import { Product } from "../models/product.models.js";
import { ApiError } from "../utils/api-error.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import cloudinary from "../utils/cloudinary.js";
import { deleteCachedImage, setCachedImage } from "../utils/image-cache.js";
import { uploadImage } from "../utils/image-upload.js";
import { redis } from "../utils/redis.js";

//controllers for creating product
export const createProduct = asyncHandler(async(req,res) => {
    const {name,description,price,sku} = req.body
    const files = req.files

    if(!name || !description || !price || !sku){
        return res.status(400).json(
            new ApiError(
                400,
                "Product fields is missing"
            )
        )
    }

    if(!files || files.length ===0){
        return res.status(400).json(
            new ApiError(
                400,
                "At least one image must be uploaded"
            )
        )
    }

    //uploading image in cloudinary
    const uploadedImages = []
    for (const file of files){
        const {response} = await uploadImage(file)
        uploadedImages.push({
            public_id:response.public_id,
            url:response.secure_url
        })
    }

    //check sku so that product is already existed or not
    const product = await Product.findOne({sku})

    if(product){
        if(name !== product.name || description !== product.description){
            return res.status(400).json(
                new ApiError(
                    400,
                    "Name and description of product with same sku should be same"
                )
            )
        }
        if(price !== product.price){
            product.price = price
        }

        product.stock += 1

        // add image if not already present
        uploadedImages.forEach((img) => {
            if (!product.imageUrl.some((i) => i.url === img.url)){
                product.imageUrl.push(img)
            }
        })
        
        await product.save({validateBeforeSave:false})
    }else{
        const newProduct = await Product.create({
            name,
            description,
            price,
            sku,
            imageUrl:uploadedImages
        })
        await newProduct.save({validateBeforeSave:false})
    }

    
    await redis.del('products:all') //delete the key while write
    return res.status(200).json(
        new ApiResponse(
            200,
            {
                name,
                description,
                price,
                sku,
                imgUrl:uploadedImages
            },
            "Product is added successfully"
        )
    )
})

//controllers for getting all products details
export const getAllProduct = asyncHandler(async (req,res)=>{
    //checking cache
    const prodKey = "products:all"
    const cached = await redis.get(prodKey)
    if(cached){
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {
                        fromCache:true,
                        products:JSON.parse(cached)
                    },
                    "All products fetched from cache"
                )
            )
    }
    //fetching all product at once
    const products = await Product.find({})
    if(!products){
        throw new ApiError(400,"Products not found")
    }

    //set in cache now
    await redis.set(prodKey,JSON.stringify(products),{EX:3600})

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    fromCache:false,
                    products
                },
                "All products fetched successfully"
            )
        )
})

//controllers for getting product details
export const getProductDetail = asyncHandler(async (req,res) => {
    const {id} = req.params
    if(!id){
        throw new ApiError(400,"Missing Id field")
    }

    //trying cache at first
    const key = `product-details:${id}`
    const cached = await redis.get(key)
    if(cached){
        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    fromCache:true,
                    product:JSON.parse(cached),
                },
                "Product retrieved from cache successfully"
            )
        )
    }

    //database fallback
    const product = await Product.findById({_id:id})
    if(!product){
        throw new ApiError(400,"Product detail not found")
    }

    await redis.set(key,JSON.stringify(product),{EX:3600})

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    fromCache:false,
                    product
                },
                "Product details fetched from database"
            )
        )
})

//controllers for updating product
export const updateProductDetails = asyncHandler(async (req,res) => {
    const {id} = req.params
    const editedData = req.body
    //copying request body to be cautious that user/admin unknowingly

    if (!id){
        throw new ApiError("Product Id is missing")
    }

    //find product
    const product = await Product.findById(id)
    if (!product) throw new ApiError(404, "Product not found");

    //handle images to remove
    let removeImages = []
    if (editedData.removeImages){
        removeImages = JSON.parse(editedData.removeImages)
    }

    if(removeImages.length > 0){
        const updatedImages = []
        for (const img of product.imageUrl){
            if(removeImages.includes(img.public_id)){
                await cloudinary.uploader.destroy(img.public_id)
            }else{
                updatedImages.push(img)
            }
        }
        product.imageUrl = updatedImages
    }

    //adding images 
    if(req.files && req.files.length > 0 ){
        for (const file of req.files ){
            const {response} = await uploadImage(file)
            product.imageUrl.push({
                public_id:response.public_id,
                url:response.secure_url
            })
        }
    }

    //for other field updating
    Object.keys(editedData).forEach((key) => {
        if (key !== "removeImages"){
            product[key] = editedData[key]
        }
    })

    //save product
    await product.save()

    
    await redis.del("products:all")
    await redis.del(`product-details:${id}`)

    return res.status(200).json(
        new ApiResponse(
            200,
            product,
            "Product updated successfully"
        )
    )
})

//controllers for deleting product
export const deleteProduct = asyncHandler(async (req,res) => {
    const { id }  = req.params
    if(!id){
        throw new ApiError(400,"Product Id is missing")
    }

    const product = await Product.findById(id)
    if(!product){
        throw new ApiError(400,"Product not found")
    }

    //deleting associated images from Cloudinary
    if(product.imageUrl && product.imageUrl.length >0){
        for (const img of product.imageUrl){
            await cloudinary.uploader.destroy(img.public_id)
            
        }
    }

    //delete product from database
    await product.deleteOne()

    
    await redis.del("products:all")
    await redis.del(`product-details:${id}`)

    return res.status(200).json(
        new ApiResponse(200,
            {},
            "Product deleted successfully"
        )
    )
})

//controllers for searching product
export const searchProduct = asyncHandler(async (req,res) => {
    const query = req.query.q || ""
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 12
    const skip = (page-1) * limit 

    if(!query.trim()){
        return res.status(200).json(
            new ApiResponse(
                200,
                {},
                "No Search query provided"
            )
        )
    }

    // Generate a unique cache key based on query, page, and limit
    const cacheKey = `search:${query.toLowerCase()}:page${page}:limit${limit}`
    const cached = await redis.get(cacheKey)
    if(cached){
        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    fromCache:true,
                    ...JSON.parse(cached)
                },
                "Search results fetched from cache"
            )
        )
    }

    const searchCondition = {
        $or:[
            {name:{$regex:query,$options:"i"}},
            {description:{$regex:query,$options:"i"}}
        ]
    }

    const products = await Product.find(searchCondition)
                                .skip(skip)
                                .limit(limit)
                                .sort({createdAt:-1})

    const total = await Product.countDocuments(searchCondition)

    const result = {
        products,
        pagination:{
            total,
            page,
            limit,
            pages:Math.ceil(total/limit)
        }
    };
    // Set result in Redis with TTL (e.g., 1 hour)
    await redis.set(cacheKey, JSON.stringify(result), {EX:3600})


    return res.status(200).json(
        new ApiResponse(
            200,
            {
                fromCache:false,
                ...result
            },
            "Search results found successfully"
        )
    )
})