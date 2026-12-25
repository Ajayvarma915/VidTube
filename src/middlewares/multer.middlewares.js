import fs from 'fs'
import os from 'os'
import path from 'path'
import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'

//temporary holding place before Cloudinary. It is outside the project and never served to anyone.
const uploadDir=path.join(os.tmpdir(),'vidtube-uploads')
fs.mkdirSync(uploadDir,{recursive:true})

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    //a unique name, so two users uploading "video.mp4" cannot overwrite each other
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + path.extname(file.originalname))
  }
})

const fileFilter=(req,file,cb)=>{
  const expected=file.fieldname==='videoFile' ? 'video/' : 'image/'
  if(!file.mimetype.startsWith(expected)){
    return cb(new ApiError(400,`${file.fieldname} must be ${expected==='video/'?'a video':'an image'}`))
  }
  cb(null,true)
}

export const upload = multer({ storage, fileFilter, limits:{ fileSize:100*1024*1024 } })
