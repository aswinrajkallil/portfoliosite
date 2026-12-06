// Field names mirror the strict admin API. Asterisks mark required inputs.
export const fields = {
  skills: 'name* group* level iconKey order',
  experience: 'company* role description startDate endDate current order',
  education: 'institution* course* degree field startDate endDate description order',
  certificates: 'title* issuer* description credentialId coverImage verificationUrl issueDate expiryDate skills order published',
  profile: 'name* title introduction about imageUrl resumeUrl email socialLinks location',
}
export const groups = ['Frontend','Backend','Database','Tools']
export const noun = {projects:'project',skills:'skill',experience:'experience',education:'education',certificates:'certificate',profile:'profile'}
export function displayName(row){return row.name || row.company || row.institution || row.title || ''}
export function label(key){return key.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase()).replace(' Url',' URL').replace(' Id',' ID')}

