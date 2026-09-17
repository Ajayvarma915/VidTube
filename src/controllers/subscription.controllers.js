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

})

const getSubscribedChannels=asyncHandler(async (req,res)=>{

})

export {toggleSubscription,userChannelSubscribers,getSubscribedChannels};
