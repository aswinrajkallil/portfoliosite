const codes={400:'VALIDATION_ERROR',401:'UNAUTHENTICATED',403:'FORBIDDEN',404:'NOT_FOUND',
  409:'CONFLICT',413:'PAYLOAD_TOO_LARGE',415:'UNSUPPORTED_MEDIA_TYPE',429:'RATE_LIMITED',
  502:'UPSTREAM_ERROR',503:'UNAVAILABLE'}

export function versionedResponse(req,res,next) {
  res.locals.version=2
  const send=res.json.bind(res)
  res.json=body=>{
    if (res.statusCode>=400) {
      res.set('Cache-Control','no-store')
      return send({error:{code:codes[res.statusCode]||'INTERNAL_ERROR',
        message:body.message,details:body.errors||[]}})
    }
    if (res.locals.pagination) return send({data:body,pagination:res.locals.pagination})
    return send({data:body})
  }
  next()
}
