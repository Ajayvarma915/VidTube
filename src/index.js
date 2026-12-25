import 'dotenv/config'   // must stay first, so every other file sees the .env values
import { app } from "./app.js";
import connectDB from "./db/index.js";

const port=process.env.PORT || process.env.port || 8000

connectDB()
.then(()=>{
    app.listen(port,()=>{
        console.log(`Server is running at port: ${port}`);
    })
})
.catch((err)=>{
    console.log("MongoDB connection error. ",err);
    process.exit(1);
})
