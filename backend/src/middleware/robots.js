export function noIndex(req,res,next){
 res.set('X-Robots-Tag','noindex, nofollow')
 next()
}

export function denyCrawling(req,res){
 res.type('text/plain').send('User-agent: *\nDisallow: /\n')
}
