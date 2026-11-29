import rateLimit from 'express-rate-limit'
export const limit=(max,windowMs)=>rateLimit({limit:max,windowMs,standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Too many requests. Try again later.'}})
