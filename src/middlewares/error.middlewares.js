import fs from 'fs'
import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'

//uploads that never reached Cloudinary must not pile up on the server
const removeTempFiles=(req)=>{
    const files=[req.file,...Object.values(req.files||{}).flat()].filter(Boolean)
    files.forEach((file)=>fs.rmSync(file.path,{force:true}))
}

//every error leaves the API as JSON, without stack traces
export const errorHandler=(err,req,res,next)=>{
    removeTempFiles(req)
    if(res.headersSent) return next(err)

    let status=500, message="Internal server error", errors=[]

    if(err instanceof ApiError){
        ({statusCode:status,message,errors}=err)
    } else if(err instanceof multer.MulterError){
        status=err.code==='LIMIT_FILE_SIZE' ? 413 : 400
        message=err.message
    } else if(err.name==='CastError' || err.name==='BSONError'){
        status=400
        message="Invalid id"
    } else if(err.name==='ValidationError'){
        status=400
        message=err.message
    } else if(err.code===11000){
        status=409
        message=`That ${Object.keys(err.keyValue||{})[0]||'value'} is already in use`
    } else if(err.status>=400 && err.status<500){
        status=err.status
        message=err.message
    }

    if(status>=500) console.error(err)

    res.status(status).json({statusCode:status,data:null,message,success:false,errors})
}
