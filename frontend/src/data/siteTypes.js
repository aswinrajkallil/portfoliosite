/** Public portfolio records as consumed by the frontend. Dates are ISO 8601 strings on the wire. */
/**
 * @typedef {string} ISODate
 * @typedef {{url:string, publicId?:string}} ImageAsset
 * @typedef {{_id:string, order:number}} OrderedRecord
 * @typedef {OrderedRecord & {
 *   title:string, slug:string, summary?:string, description?:string, category?:string,
 *   phase?:string, status:'planned'|'in-progress'|'completed', techStack:string[],
 *   coverImage?:ImageAsset|null, gallery?:ImageAsset[], featured:boolean, published:boolean,
 *   githubUrl?:string, liveUrl?:string, startDate?:ISODate|null, completionDate?:ISODate|null
 * }} Project
 * @typedef {OrderedRecord & {name:string, group:string, level?:number, iconKey?:string}} Skill
 * @typedef {OrderedRecord & {company:string, role?:string, description?:string,
 *   startDate?:ISODate|null, endDate?:ISODate|null, current?:boolean}} Experience
 * @typedef {OrderedRecord & {institution:string, course:string, degree?:string, field?:string,
 *   startDate?:ISODate|null, endDate?:ISODate|null, description?:string}} Education
 * @typedef {OrderedRecord & {title:string, issuer:string, description?:string, credentialId?:string,
 *   coverImage?:ImageAsset|null, verificationUrl?:string, issueDate?:ISODate|null,
 *   expiryDate?:ISODate|null, skills?:string[], published:boolean}} Certificate
 * @typedef {{name?:string, title?:string, introduction?:string, about?:string, imageUrl?:string,
 *   resumeUrl?:string, email?:string, socialLinks?:string[], location?:string}} Profile
 * @typedef {{heroTitle?:string, heroSubtitle?:string, heroDescription?:string, availability?:boolean,
 *   profileDisplayMode?:"avatar"|"photo", email?:string, location?:string, resumeUrl?:string, socials:{github?:string, linkedin?:string},
 *   seo:{title?:string, description?:string, ogImage?:string}, connectTitle?:string, techStackTitle?:string,
 *   technologiesTitle?:string, technologiesDescription?:string, roadmapTitle?:string, roadmapDescription?:string,
 *   contactTitle?:string, contactDescription?:string, footerName?:string, footerTagline?:string,
 *   copyrightText?:string, chatbotGreeting?:string}} Settings
 * @typedef {{enabled?:boolean, assistantName?:string, headerSubtitle?:string, inputPlaceholder?:string,
 *   greeting?:string, errorMessage?:string, suggestedQuestions?:string[]}} PublicChatConfig
 * @typedef {{projects:Project[], skills:Skill[], experience:Experience[], education:Education[],
 *   certificates:Certificate[], profile:Profile, settings:Settings, chatConfig?:PublicChatConfig}} Site
 */
export {}
