import axios from "axios"

// Use the current server for API calls (no /api/v1 prefix since our routes are directly under /auth)
const api = axios.create({
    baseURL: window.location.origin
})

export default api