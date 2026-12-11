export function uploadImage(file, progress, { profile = false } = {}) {
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest()
    xhr.open('POST',(import.meta.env.VITE_API_URL || '').replace(/\/+$/,'')+'/api/admin/uploads'+(profile?'?purpose=profile':''))
    xhr.withCredentials=true
    xhr.timeout=60000
    xhr.responseType='json'
    xhr.upload.onprogress=e=>{if(e.lengthComputable) progress(Math.round(e.loaded/e.total*100))}
    xhr.onload=()=>{
      if(xhr.status===201 && xhr.response?.publicId && xhr.response?.url)resolve(xhr.response)
      else reject(Object.assign(new Error(xhr.response?.message || 'Image upload failed'),{status:xhr.status}))
    }
    xhr.onerror=xhr.ontimeout=()=>reject(new Error('Upload interrupted. Please retry.'))
    const data=new FormData()
    data.append('image',file)
    xhr.send(data)
  })
}
