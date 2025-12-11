import { redis } from "./redis.js";

export const getCachedImage = async (publicId) => {
    const imgKey = `imgurl:${publicId}`
    await redis.get(imgKey)
}

export const deleteCachedImage = async (publicId) => {
    const imgKey = `imgurl:${publicId}`
    await redis.del(imgKey)
}

export const setCachedImage = async (publicId,imgUrl,ttl=3600) => {
    const imgKey = `imgurl:${publicId}`
    await redis.set(imgKey,imgUrl,{EX:ttl})
}