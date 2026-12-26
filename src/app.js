import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { errorHandler } from './middlewares/error.middlewares.js'

const app=express();

//behind a hosting provider's proxy, so req.protocol is https
if(process.env.NODE_ENV==='production') app.set('trust proxy',1)

const corsOrigin=process.env.CORS_ORIGIN
app.use(
    cors({
        origin: corsOrigin?.includes(',') ? corsOrigin.split(',').map((o)=>o.trim()) : corsOrigin,
        credentials:true
    })
)

//common middleware
app.use(express.json({limit:"16kb"}))
app.use(express.urlencoded({extended:true,limit:"16kb"}))
app.use(cookieParser())
//Express 5 leaves req.body undefined when a request has no body
app.use((req,_,next)=>{ req.body??={}; next() })

//import routes
import healthCheckRouter from './routes/healthcheck.routes.js';
import userRouter from './routes/user.routes.js'
import videoRouter from './routes/video.routes.js'
import likeRouter from './routes/like.routes.js'
import commentRouter from './routes/comment.routes.js'
import tweetRouter from './routes/tweet.routes.js'
import playlistRouter from './routes/playlist.routes.js'
import subscriptionRouter from './routes/subscription.routes.js';
import dashboardRouter from './routes/dashboard.routes.js'

app.use('/api/v1/healthCheck',healthCheckRouter);
app.use('/api/v1/users',userRouter);
app.use('/api/v1/videos',videoRouter);
app.use('/api/v1/likes',likeRouter);
app.use('/api/v1/comments',commentRouter);
app.use('/api/v1/tweets',tweetRouter);
app.use('/api/v1/playlists',playlistRouter);
app.use('/api/v1/subscriptions',subscriptionRouter);
app.use('/api/v1/dashboard', dashboardRouter);

//what someone sees on opening the server's address
app.get('/',(req,res)=>res.json({
    name:'VidTube API',
    description:'Backend for a video sharing platform: accounts, videos, playlists, comments, likes, subscriptions and a channel dashboard',
    status:'running',
    healthCheck:'/api/v1/healthCheck',
    routes:['users','videos','comments','likes','playlists','subscriptions','tweets','dashboard'].map((name)=>`/api/v1/${name}`),
    source:'https://github.com/Ajayvarma915/VidTube'
}))

//anything else is a JSON 404, like every other error
app.use((req,res)=>res.status(404).json({statusCode:404,data:null,message:`No route for ${req.method} ${req.path}`,success:false,errors:[]}))

//must be registered after the routes
app.use(errorHandler)

export {app};
