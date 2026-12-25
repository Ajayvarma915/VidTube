import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { toggleSubscription,getSubscribedChannels,userChannelSubscribers } from "../controllers/subscription.controllers.js";
import {Router} from 'express'

const router=Router();

router.use(verifyJwt);

router.route('/c/:channelId').get(userChannelSubscribers).post(toggleSubscription);
router .route('/u/:subscriberId').get(getSubscribedChannels);

export default router;