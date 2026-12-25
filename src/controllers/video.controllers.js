import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Video } from "../models/video.models.js";
import { User } from "../models/user.models.js";
import mongoose,{isValidObjectId} from "mongoose";
import { deleteFromCloudinary, uploadOnCloudinary } from "../utils/cloudinary.js";

const getVideoInfo=asyncHandler(async (req,res)=>{
    const {videoId}=req.params;

    if(!isValidObjectId(videoId)){
        throw new ApiError(400,"Invalid video Id");
    }

    const video=await Video.findById(videoId);

    //an unpublished video is visible to its owner only
    if(!video || (!video.isPublished && video.owner.toString()!==req.user._id.toString())){
        throw new ApiError(404,"video doesn't exists with the video Id");
    }

    //opening a video counts a view and adds it to the viewer's watch history
    await Video.updateOne({_id:video._id},{$inc:{views:1}});
    await User.updateOne({_id:req.user._id},{$addToSet:{watchHistory:video._id}});
    video.views+=1;

    return res.status(200).json(new ApiResponse(200,video,"video info fetched successfully"));
})

const getVideoOwnerInfo=asyncHandler(async (req,res)=>{
    const {videoId}=req.params;

    const video=await Video.aggregate([
        {
            $match:{
                _id: new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $lookup:{
                from:'users',
                localField:'owner',
                foreignField:'_id',
                as:'videoOwner'              
            }
        },
        {
            $unwind:"$videoOwner"
        },
        {
            $project:{ 
                _id:1,
                "videoOwner.username":1,
                "videoOwner.email":1,
                "videoOwner.fullName":1
            }
        }
    ])

    if(!video?.length){
        throw new ApiError(404,"video owner info not found")
    }

    return res.status(200).json(new ApiResponse(200,video[0],"Video owner info fetched successfully"))
})

const SORTABLE_FIELDS=['createdAt','views','duration','title']

const getAllVideos=asyncHandler(async (req,res)=>{
    const {page=1,limit=10,query,sortBy='createdAt',sortType='desc',userId}=req.query;

    const matchConditions={
        isPublished:true
    }

    if(userId){
        if(!isValidObjectId(userId)){
            throw new ApiError(400,"Invalid user Id");
        }
        matchConditions.owner=new mongoose.Types.ObjectId(userId);
    }

    if(query){
        //escaped, so the search text is matched literally and cannot run as a pattern
        const text=String(query).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
        matchConditions.$or=[
            {title:{ $regex: text, $options:'i'}},
            {description:{$regex: text, $options:'i'}}
        ];
    }

    const sortField=SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'createdAt';

    const pipeline=[
        {
            $match:matchConditions
        },
        {
            $lookup:{
                from:'users',
                localField:'owner',
                foreignField:'_id',
                as:'ownerDetails',
                pipeline:[
                    {
                        $project:{
                            fullName:1,
                            username:1,
                            avatar:1
                        }
                    }
                ]
            }
        },
        {
            $addFields:{
                ownerDetails: {$first:'$ownerDetails'}
            }
        },
        {
            $sort:{
                [sortField]:sortType==='desc'?-1:1
            }
        }
    ];

    const options= {
        page: Math.max(parseInt(page,10) || 1, 1),
        limit: Math.min(Math.max(parseInt(limit,10) || 10, 1), 50),
        customLabels:{
            totalDocs: 'totalVideos',
            docs: 'videos'
        }
    }

    const paginatedVideos= await Video.aggregatePaginate(Video.aggregate(pipeline),options);

    return res.status(200).json(new ApiResponse(200,paginatedVideos,"Videos fetched successfully"));
})

const publishVideo=asyncHandler(async (req,res)=>{
    const {title,description}= req.body;

    if([title,description].some((field)=>!field?.trim())){
        throw new ApiError(400,"Title and Description are required!!!");
    }

    const videoLocalPath=req.files?.videoFile?.[0]?.path;
    const thumbnailLocalUpload=req.files?.thumbnail?.[0]?.path;

    if(!videoLocalPath){
        throw new ApiError(400,"Video file is required!!!");
    }

    if(!thumbnailLocalUpload){
        throw new ApiError(400,"Thumbnail file is required!!!");
    }

    const videoUpload=await uploadOnCloudinary(videoLocalPath);
    if(!videoUpload){
        throw new ApiError(500,"Error while uploading video to cloudinary");
    }

    const thumbnailUpload=await uploadOnCloudinary(thumbnailLocalUpload);
    if(!thumbnailUpload){
        await deleteFromCloudinary(videoUpload.public_id,'video');
        throw new ApiError(500,"Error while uploading thumbnail to cloudinary");
    }

    const video=await Video.create({
        title,
        description,
        videoFile: videoUpload.secure_url,
        thumbnail: thumbnailUpload.secure_url,
        duration: videoUpload.duration,
        owner: req.user._id,
        isPublished:true
    });

    const uploadedVideo=await Video.findById(video._id);

    if(!uploadedVideo){
        throw new ApiError(500,"Something went wrong while saving the video to the database");
    }

    return res.status(201).json(new ApiResponse(201,uploadedVideo,"video published successfully"));
})
 
const updateVideo=asyncHandler(async (req,res)=>{
    const {videoId}=req.params;
    const {title,description}=req.body;
    const thumbnailLocalPath=req.file?.path;

    if(!title && !description && !thumbnailLocalPath){
        throw new ApiError(400,"Please provide atleast one field to update");
    }

    if(!isValidObjectId(videoId)){
        throw new ApiError(400,"Invalid video Id");
    }

    const video= await Video.findById(videoId);

    if(!video){
        throw new ApiError(404,"Video not found");
    }

    if(video.owner.toString()!==req.user._id.toString()){
        throw new ApiError(403,"You do not have permission to update this video");
    }

    let thumbnailUrl=video.thumbnail;

    if(thumbnailLocalPath){
        const thumbnailUpload=await uploadOnCloudinary(thumbnailLocalPath);
        if(!thumbnailUpload?.secure_url){
            throw new ApiError(500,"Error while uploading new thumbnail");
        }
        thumbnailUrl=thumbnailUpload.secure_url;

        const oldThumbnailPublicId=video.thumbnail.split('/').pop().split('.')[0];

        await deleteFromCloudinary(oldThumbnailPublicId);
    }
    const updatedVideo=await Video.findByIdAndUpdate(
        videoId,
        {
            $set:{
                title: title || video.title,
                description: description || video.description,
                thumbnail: thumbnailUrl
            }
        },
        {
            returnDocument:'after'
        }
    );

    return res.status(200).json(new ApiResponse(200,updatedVideo,"Video updated successfully"));
})

const deleteVideo=asyncHandler(async (req,res)=>{
    const {videoId}=req.params;

    if(!isValidObjectId(videoId)){
        throw new ApiError(400,"Invalid video Id");
    }

    const video=await Video.findById(videoId);

    if(!video){
        throw new ApiError(404,"Video not found");
    }

    if(video.owner.toString()!==req.user?._id.toString()){
        throw new ApiError(403,"You do not have permission to delete this video");
    }

    const videoPublicId=video.videoFile.split('/').pop().split('.')[0]
    const thumbnailPublicId=video.thumbnail.split('/').pop().split('.')[0]

    await deleteFromCloudinary(videoPublicId,'video');
    await deleteFromCloudinary(thumbnailPublicId);

    await Video.findByIdAndDelete(videoId);

    return res.status(200).json(new ApiResponse(200,{},"Video deleted successfully"));
})

export {getVideoInfo,getVideoOwnerInfo,getAllVideos,publishVideo,updateVideo,deleteVideo};