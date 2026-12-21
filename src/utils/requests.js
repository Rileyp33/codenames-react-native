import axios from 'axios'
import { API_HOST } from './config'

export const BASE_URL = `https://${API_HOST}/api/v1/`
export const CABLE_URL = `wss://${API_HOST}/cable`

axios.defaults.timeout = 15000

export async function apiCall(body, method, urlSuffix, contentType = 'application/json') {
  return axios({
    method: method,
    url: BASE_URL + urlSuffix,
    data: body,
    headers: {
      'content-type': contentType
    }
  })
}
