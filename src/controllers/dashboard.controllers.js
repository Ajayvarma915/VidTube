import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { Video } from "../models/video.models";
import { ApiResponse } from "../utils/ApiResponse";
import { Video } from "../models/video.models";
import mongoose from "mongoose";
import { Subscription } from "../models/subscription.models";
import { Like } from "../models/like.models";

const getChannelStats=asyncHandler(async (req,res)=>{
    const userId=req.user._id;

    const[totalVideos,totalViewsResult,totalSubscribers,videoLikesResult]=await Promise.all([
        Video.countDocuments({owner:new mongoose.Types.ObjectId(userId)}),

        Video.aggregate([
            {
                $match:{
                    owner:new mongoose.Types.ObjectId(userId)
                }
            },
            {
                $group:{
                    _id:null,
                    totalViews:{
                        $sum:'$views'
                    }
                }
            }
        ]),

        Subscription.countDocuments({channel:new mongoose.Types.ObjectId(userId)}),

        Video.aggregate([
            {
                $match:{
                    owner:new mongoose.Types.ObjectId
                }
            },
            {
                $lookup:{
                    from:'likes',
                    localField:'_id',
                    foreignField:'video',
                    as:'likes'
                }
            },
            {
                $project:{
                    likesCount:{
                        $size:'$likes'
                    }
                }
            },
            {
                $group:{
                    _id:null,
                    totalLikes:{
                        $sum:'$likesCount'
                    }
                }
            }
        ])
    ])

    const totalViews=totalViewsResult.length>0 ? totalViewsResult[0].totalViews:0;
    const totalLikes=videoLikesResult.length>0 ? videoLikesResult[0].totalLikes:0;

    const stats={
        totalVideos,
        totalViews,
        totalSubscribers,
        totalLikes
    }

    return res.status(200).json(new ApiResponse(200,stats,"Channel stats fetched successfully"));
})

const getChannelVideos=asyncHandler(async (req,res)=>{
    const userId=req.user._id;

    const videos=await Video.find({owner:userId}).sort({createAt:-1});

    return res.status(200).json(new ApiResponse(200, videos,"Channel videos fetched successfully"));
})

export {getChannelStats,getChannelVideos}