import { createClient } from "redis"

export const redis = createClient({
    url:process.env.REDIS_URL,
})

redis.on("error",(error) => console.error("Redis Connection Error: ",error));

//Connect to redis
await redis.connect()

console.log("Redis connected successfully")