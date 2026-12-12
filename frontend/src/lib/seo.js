export const origin = 'https://aswinraj.dev'
export const title = 'Aswin Raj K C | MERN Stack Developer, Kerala, India'
export function optimizedImage(url, width) {
    // Serve the local WebP only while the admin-selected Cloudinary asset matches.
    if (url === 'https://res.cloudinary.com/k4psbsqi/image/upload/v1797007598/portfolio/profile/buolnqnpssfqyxbmnf4h.jpg' && width === 800) return '/portrait-v1797007598.webp'
    return typeof url === 'string' && /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d+\//.test(url)
        ? url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`)
        : url
}
