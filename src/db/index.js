import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB=async()=>{
    try {
        //dbName also works with Atlas connection strings that end in "?..."
        const connectionInstance=await mongoose.connect(process.env.MONGODB_URI,{dbName:DB_NAME})
        console.log(`MongoDB connected successfully! DB host: ${connectionInstance.connection.host}`)
    } catch (error) {
        console.log("MongoDB connection error.",error);
        process.exit(1);
    }
}

export default connectDB;
