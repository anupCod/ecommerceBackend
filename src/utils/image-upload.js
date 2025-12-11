import cloudinary from "./cloudinary.js"

export const uploadImage = async(file) => {
    const response = await new Promise((resolve,reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder:"ecommerceImages",
                resource_type:"auto"
            },
            (error,result) => error ? reject(error) : resolve(result)
        )
        stream.end(file.buffer) //send buffer file bytes to cloudinary from memory
    })

    return {response}
}