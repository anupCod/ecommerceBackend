import dotenv from "dotenv"
dotenv.config({
    path:"./.env"
})
import {redis}  from "./utils/redis.js";
import app from "./app.js";
import { connectDB } from "./db/index.js";

const port = process.env.PORT || 5000

connectDB()
    .then(()=>{
        app.listen(port,() => {
            console.log(`Server is listening on port http://localhost:${port}`)
        })
    })
    .catch((error) => {
        console.log("Database connection error",error)
        process.exit(1)
    })
