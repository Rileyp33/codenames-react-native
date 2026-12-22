// Read-only check that the App Store Connect key works and the app exists.
import { createPrivateKey, sign } from 'node:crypto'
const { ASC_KEY = '', ASC_KEY_ID = '', ASC_ISSUER_ID = '' } = process.env
for (const [name, value] of Object.entries({ ASC_KEY, ASC_KEY_ID, ASC_ISSUER_ID })) console.log(name, value ? 'is set' : 'is MISSING')
if (!ASC_KEY || !ASC_KEY_ID || !ASC_ISSUER_ID) process.exit(1)
let key
try { key = createPrivateKey(ASC_KEY) } catch { console.log('ASC_KEY is not a valid .p8 file'); process.exit(1) }
console.log('ASC_KEY parses')
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const body = `${part({ alg: 'ES256', kid: ASC_KEY_ID.trim(), typ: 'JWT' })}.${part({ iss: ASC_ISSUER_ID.trim(), iat: now, exp: now + 300, aud: 'appstoreconnect-v1' })}`
const token = `${body}.${sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`
const get = async (path) => {
  const response = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, { headers: { authorization: `Bearer ${token}` } })
  const json = await response.json()
  if (!response.ok) { console.log('Apple refused:', response.status, json.errors?.map((e) => `${e.code}: ${e.title}`).join('; ')); process.exit(1) }
  return json.data
}
const [app] = await get('apps?filter[bundleId]=com.RP.Codenames')
if (!app) { console.log('Key works, but no app with bundle ID com.RP.Codenames'); process.exit(1) }
console.log('App found')
const builds = await get(`builds?filter[app]=${app.id}&sort=-uploadedDate&limit=2`)
for (const { attributes: b } of builds) console.log(`Build ${b.version}: ${b.processingState}, expired ${b.expired}, encryption answer needed ${b.usesNonExemptEncryption === null}`)
const groups = await get(`betaGroups?filter[app]=${app.id}&limit=20`)
console.log('Tester groups:', groups.length)
for (const { attributes: g } of groups) console.log(`Group: ${g.isInternalGroup ? 'internal' : 'external'}, gets every build automatically: ${Boolean(g.hasAccessToAllBuilds)}`)
