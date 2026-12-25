import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.models.js";
import { uploadOnCloudinary,deleteFromCloudinary } from "../utils/cloudinary.js";
import jwt from 'jsonwebtoken'
import mongoose from "mongoose";
import { cookieOptions } from "../utils/cookies.js";

const generateAccessAndRefreshToken=async(userId)=>{
    try {
        const user=await User.findById(userId);
        
        if(!user){
            throw new ApiError(404,"User not found with the userId: ",userId);
        }

        const accessToken=await user.generateAccessToken();
        const refreshToken=await user.generateRefreshToken();

        user.refreshToken=refreshToken;
        await user.save({validateBeforeSave:false});

        return {accessToken,refreshToken};
    } catch (error) {
        console.log("error generating access and refresh token.");
        throw new ApiError(500,"error generating access and refresh tokens");
    }
}

const registerUser=asyncHandler(async (req,res)=>{
    const {fullName,email,username,password}=req.body;

    if([fullName,email,username,password].some((field)=>!field?.trim())){
        throw new ApiError(400,"All fields are required!!!")
    }

    const existingUser=await User.findOne({$or:[{username},{email}]});
    if(existingUser){
        throw new ApiError(409,"User with email or username already exists")
    }

    const avatarLocalPath=req.files?.avatar?.[0]?.path
    const coverLocalPath=req.files?.coverImage?.[0]?.path

    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar file is missing")
    }

    const avatar=await uploadOnCloudinary(avatarLocalPath);
    if(!avatar){
        throw new ApiError(500,"Failed to upload avatar");
    }

    //the cover image is optional
    const coverImage=await uploadOnCloudinary(coverLocalPath);
    if(coverLocalPath && !coverImage){
        await deleteFromCloudinary(avatar.public_id)
        throw new ApiError(500,"Failed to upload coverImage");
    }

    try {
        const user=await User.create({
            fullName,
            avatar: avatar.secure_url,
            coverImage:coverImage?.secure_url || "",
            email,
            password,
            username:username.toLowerCase()
        })

        //never send back the user document itself: it holds the password hash
        const createdUser=await User.findById(user._id).select("-password -refreshToken");
        if(!createdUser){
            throw new ApiError(500,"User creation failed!!!");
        }

        return res.status(201).json(new ApiResponse(201,createdUser,"user created successfully"));
    } catch (error) {
        console.log("user creation failed",error)
        await deleteFromCloudinary(avatar.public_id)
        if(coverImage){
            await deleteFromCloudinary(coverImage.public_id)
        }

        throw new ApiError(500,"Registering a user failed and images were deleted");
    }
})

const loginUser=asyncHandler(async (req,res)=>{
    const {email,username,password}=req.body;

    if((!email && !username) || !password){
        throw new ApiError(400,"Email or username, and password, are required");
    }

    const user=await User.findOne({
        $or:[email && {email},username && {username}].filter(Boolean)
    })

    //one message for both cases, so nobody can probe which accounts exist
    if(!user || !(await user.isPasswordCorrect(password))){
        throw new ApiError(401,"Invalid Credentials");
    }

    const {accessToken,refreshToken}=await generateAccessAndRefreshToken(user._id);

    const loggedInUser=await User.findById(user._id).select("-password -refreshToken");

    return res.status(200)
    .cookie('accessToken',accessToken,cookieOptions())
    .cookie('refreshToken',refreshToken,cookieOptions())
    .json(new ApiResponse(200,loggedInUser,"User logged in successfully"))
})

const logoutUser=asyncHandler(async (req,res)=>{
    await User.findByIdAndUpdate(req.user._id,{$unset:{refreshToken:1}})

    return res.status(200)
    .clearCookie('accessToken',cookieOptions())
    .clearCookie('refreshToken',cookieOptions())
    .json(new ApiResponse(200,{},"User logged out successfully"))
})

const refreshAccessToken=asyncHandler(async (req,res)=>{
    const incomingRefreshToken=req.cookies?.refreshToken || req.body?.refreshToken;

    if(!incomingRefreshToken){
        throw new ApiError(401,"Refresh Token is required");
    }

    let decodedToken;
    try {
        decodedToken=jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET);
    } catch (error) {
        throw new ApiError(401,"Invalid Refresh Token");
    }

    const user=await User.findById(decodedToken._id);
    if(!user || incomingRefreshToken!==user.refreshToken){
        throw new ApiError(401,"Invalid Refresh Token");
    }

    const {accessToken,refreshToken:newRefreshToken}=await generateAccessAndRefreshToken(user._id);

    return res.status(200)
    .cookie('accessToken',accessToken,cookieOptions())
    .cookie('refreshToken',newRefreshToken,cookieOptions())
    .json(new ApiResponse(200,{accessToken,refreshToken:newRefreshToken},"access token refreshed successfully"));
})

const changeCurrentPassword=asyncHandler(async (req,res)=>{
    const {oldPassword,newPassword}=req.body;

    if(!oldPassword || !newPassword){
        throw new ApiError(400,"Old and new password are required");
    }

    const user=await User.findById(req.user?._id);

    const isPasswordValid=await user.isPasswordCorrect(oldPassword);

    if(!isPasswordValid){
        throw new ApiError(401,"password is incorrect");
    }

    user.password=newPassword;
    //other devices must sign in again with the new password
    user.refreshToken=undefined;

    await user.save({validateBeforeSave:false});

    return res.status(200).json(new ApiResponse(200,{},"Password changed successfully"));
})

const getCurrentUser=asyncHandler(async (req,res)=>{
    return res.status(200).json(new ApiResponse(200,req.user,"Current user"));
})

const updateAccountDetails=asyncHandler(async (req,res)=>{
    const {fullName,email}=req.body;

    if(!fullName){
        throw new ApiError(400,"Fullname is required");
    }

    if(!email){
        throw new ApiError(400,"email is required");
    }

    const user=await User.findByIdAndUpdate(req.user?._id,
        {
            fullName:fullName,
            email:email
        },
        {
            returnDocument:'after'
        }
    ).select("-password -refreshToken");

    return res.status(200).json(new ApiResponse(200,user,"Account details updated successfully"))
})

const updateUserAvatar=asyncHandler(async (req,res)=>{
    const avatarLocalPath=req.file?.path;

    if(!avatarLocalPath){
        throw new ApiError(400,"File is required");
    }

    const avatar=await uploadOnCloudinary(avatarLocalPath);

    if(!avatar?.secure_url){
        throw new ApiError(500,"Something went wrong while uploading avatar");
    }
    const user=await User.findByIdAndUpdate(req.user?._id,
        {
            $set:{
                avatar:avatar.secure_url
            }
        },
        {
            returnDocument:'after'
        }
    ).select("-password -refreshToken");

    return res.status(200).json(new ApiResponse(200,user,"Avatar updated successfully"))
})

const updateUserCoverImage=asyncHandler(async (req,res)=>{
    const coverImageLocalPath=req.file?.path;

    if(!coverImageLocalPath){
        throw new ApiError(400,"File is required");
    }

    const coverImage=await uploadOnCloudinary(coverImageLocalPath);

    if(!coverImage?.secure_url){
        throw new ApiError(500,"Something went wrong while uploading avatar");
    }
    const user=await User.findByIdAndUpdate(req.user?._id,
        {
            $set:{
                coverImage:coverImage.secure_url
            }
        },
        {
            returnDocument:'after'
        }
    ).select("-password -refreshToken");

    return res.status(200).json(new ApiResponse(200,user,"coverImage updated successfully"))
})

const getUserChannelProfile=asyncHandler(async (req,res)=>{
    const {username}=req.params;

    if(!username?.trim()){
        throw new ApiError(404,"user doesn't exists!!!");
    }

    const channel=await User.aggregate([
        {
            $match:{
                username:username?.toLowerCase()
            }
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"channel",
                as:"subscribers"
            }
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"subscriber",
                as:"subscribedTo"
            }
        },
        {
            $addFields:{
                subscribersCount:{
                    $size:"$subscribers"
                },
                channelsSubscribedTo:{
                    $size:"$subscribedTo"
                },
                isSubscribed:{
                    $cond: {
                        if:{$in:[req.user?._id,"$subscribers.subscriber"]},
                        then:true,
                        else:false
                    }
                }
            }
        },
        {
            //project only the necessary data
            $project:{
                fullName:1,
                username:1,
                avatar:1,
                subscribersCount:1,
                channelsSubscribedTo:1,
                isSubscribed:1,
                coverImage:1, 
                email:1
            }
        }
    ])

    if(!channel?.length){
        throw new ApiError(404,"Channel not found")
    }

    return res.status(200).json(new ApiResponse(200,channel[0],"Channel profile fetched successfully"))
})

const getWatchHistory=asyncHandler(async (req,res)=>{
    const user=await User.aggregate([
        {
            $match:{
                _id:new mongoose.Types.ObjectId(req.user?._id)
            }
        },
        {
            $lookup:{
                from:'videos',
                localField:'watchHistory',
                foreignField:'_id',
                as:'watchHistory',
                pipeline:[
                    {
                        $lookup:{
                            from:'users',
                            localField:'owner',
                            foreignField:'_id',
                            as:'owner',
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
                            owner:{
                                $first:"$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])

    return res.status(200).json(new ApiResponse(200,user[0]?.watchHistory || [],"watch history fetched successfully"))
})

export {registerUser,loginUser,refreshAccessToken,logoutUser,changeCurrentPassword,getCurrentUser,updateAccountDetails,updateUserAvatar,updateUserCoverImage,getUserChannelProfile,getWatchHistory}