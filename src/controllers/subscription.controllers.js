import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Subscription } from "../models/subscription.models.js";
import mongoose,{isValidObjectId} from 'mongoose'

const toggleSubscription=asyncHandler(async (req,res)=>{
    const {channelId}=req.params;

    if(!isValidObjectId(channelId)){
        throw new ApiError(404,"Invalid Channel ID");
    }

    if(channelId===req.user._id.toString()){
        throw new ApiError(400,"You cannot subscribe to your own channel");
    }

    const isSubscribed=await Subscription.findOne({
        subscriber: req.user._id,
        channel:channelId
    });

    if(isSubscribed){
        await Subscription.findByIdAndDelete(isSubscribed._id);
        return res.status(200).json(new ApiResponse(200,{isSubscribed:false},"UnSubscribed Successfully"));
    }

    await Subscription.create({
        subscriber:req.user._id,
        channel:channelId
    });

    return res.status(200).json(new ApiResponse(200,{isSubscribed:true},"Subscribed Successfully"));
})

const userChannelSubscribers=asyncHandler(async (req,res)=>{
    const {channelId}=req.params;

    if(!isValidObjectId(channelId)){
        throw new ApiError(404,"Invalid Channel ID");
    }

    const subscribers=await Subscription.aggregate([
        {
            $match:{
                channel:new mongoose.Types.ObjectId(channelId)
            }
        },
        {
            $lookup:{
                from:'users',
                localField:'subscriber',
                foreignField:'_id',
                as:'subscriberDetails',
                pipeline:[
                    {
                        $project:{
                            username:1,
                            fullName:1,
                            avatar:1
                        }
                    }
                ]
            }
        },
        {
            $unwind:'$subscriberDetails'
        },
        {
            $project:{
                subscriberDetails:1,
                createdAt:1
            }
        }
    ]);

    return res.status(200).json(new ApiResponse(200,subscribers,"Subscribers fetched successfully"));
})

const getSubscribedChannels=asyncHandler(async (req,res)=>{
    const {subscriberId}=req.params;

    if(!isValidObjectId(subscriberId)){
        throw new ApiError(400,"Invalid Subscriber ID");
    }

    const channels=await Subscription.aggregate([
        {
            $match:{
                subscriber:new mongoose.Types.ObjectId(subscriberId)
            }
        },
        {
            $lookup:{
                from:'users',
                localField:'channel',
                foreignField:'_id',
                as:'channelDetails',
                pipeline:[
                    {
                        $project:{
                            username:1,
                            fullName:1,
                            avatar:1
                        }
                    }
                ]
            }
        },
        {
            $unwind:'$channelDetails'
        },
        {
            $project:{
                channelDetails:1,
                createdAt:1
            }
        }
    ]);

    return res.status(200).json(new ApiResponse(200,channels,"Subscribed Channels fetched successfully"));
})

export {toggleSubscription,userChannelSubscribers,getSubscribedChannels};
