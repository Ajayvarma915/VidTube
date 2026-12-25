import {v2 as cloudinary} from 'cloudinary'
import fs from 'fs'
//configure cloudinary
import 'dotenv/config'

cloudinary.config({
    cloud_name:process.env.CLOUDINARY_NAME,
    api_key:process.env.CLOUDINARY_API_KEY,
    api_secret:process.env.CLOUDINARY_API_SECRET
})

const uploadOnCloudinary= async(localFilePath)=>{
    try {
        if(!localFilePath) return null;
        const uploadResult=await cloudinary.uploader.upload(
            localFilePath,{
                resource_type:'auto'
            }
        )

        console.log('File uploaded on cloudinary. File src: ',uploadResult.secure_url);
        return uploadResult;
    } catch (error) {
        console.log("Error on Cloudinary",error)
        return null;
    } finally {
        //uploaded or not, the local copy is no longer needed
        if(localFilePath) fs.rmSync(localFilePath,{force:true});
    }
}

//videos must be deleted with resourceType "video", otherwise Cloudinary looks for an image
const deleteFromCloudinary=async(publicId,resourceType='image')=>{
    try {
        await cloudinary.uploader.destroy(publicId,{resource_type:resourceType});
        console.log("deleted from cloudinary successfully public Id: ",publicId);
    } catch (error) {
        console.log('error deleting from cloudinary ',error);
        return null;
    }
}

export {uploadOnCloudinary,deleteFromCloudinary};
