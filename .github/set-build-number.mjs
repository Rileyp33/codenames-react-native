// Numbers the build one above the newest on App Store Connect, so failed runs
// and pushes to main never use up a number.
import { createSign } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const { ASC_KEY, ASC_KEY_ID, ASC_ISSUER_ID } = process.env
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const unsigned = [
  encode({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }),
  encode({ iss: ASC_ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })
].join('.')
const signature = createSign('SHA256').update(unsigned).sign({ key: ASC_KEY, dsaEncoding: 'ieee-p1363' }, 'base64url')

const get = async (path) => {
  const response = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, {
    headers: { authorization: `Bearer ${unsigned}.${signature}` }
  })
  if (!response.ok) throw new Error(`App Store Connect said ${response.status}: ${await response.text()}`)
  return (await response.json()).data
}

const config = JSON.parse(readFileSync('app.json', 'utf8'))
const { bundleIdentifier } = config.expo.ios
const app = (await get(`apps?filter[bundleId]=${bundleIdentifier}`)).find((a) => a.attributes.bundleId === bundleIdentifier)
if (!app) throw new Error(`No app ${bundleIdentifier} on App Store Connect`)
const builds = await get(`builds?filter[app]=${app.id}&sort=-uploadedDate&limit=200&fields[builds]=version`)
const newest = Math.max(0, ...builds.map((build) => Number.parseInt(build.attributes.version, 10) || 0))

config.expo.ios.buildNumber = String(newest + 1)
writeFileSync('app.json', JSON.stringify(config, null, 2))
console.log(`Newest build is ${newest}, so this one is ${newest + 1}`)
