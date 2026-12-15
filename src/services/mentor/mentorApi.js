/**
 * Sesión y cliente HTTP de Mentoría Educativa (/mentor).
 * Token propio del módulo (no toca la sesión de la Plataforma). Solo el token vive en
 * localStorage; el usuario se vuelve a pedir a `auth/me` al recargar.
 */

import Vue from 'vue'
import axios from 'axios'

const LLAVE = 'mentor_token'

const raiz = process.env.apiProlipa
const BASE = raiz ? `${raiz.replace(/\/?$/, '/')}api/mentor/` : '/api/mentor/'

function leerToken () {
  try { return localStorage.getItem(LLAVE) } catch (e) { return null }
}

export const sesion = Vue.observable({ token: leerToken(), usuario: null })

export function guardarSesion (token, usuario) {
  sesion.token = token
  sesion.usuario = usuario
  try { localStorage.setItem(LLAVE, token) } catch (e) { /* sin localStorage */ }
}

export function cerrarSesion () {
  sesion.token = null
  sesion.usuario = null
  try { localStorage.removeItem(LLAVE) } catch (e) { /* sin localStorage */ }
}

/** Convierte cualquier fallo en un Error con mensaje legible; 401 cierra la sesión. */
async function llamar (config) {
  try {
    const r = await axios({
      baseURL: BASE,
      headers: { Accept: 'application/json', ...(sesion.token ? { Authorization: `Bearer ${sesion.token}` } : {}) },
      ...config
    })
    return r.data
  } catch (e) {
    const resp = e.response
    let mensaje = 'No se pudo conectar con el servidor.'
    if (resp) {
      const errores = resp.data && resp.data.errors
      mensaje = (errores && Object.values(errores)[0][0]) || (resp.data && resp.data.message) || `Error ${resp.status}`
      if (resp.status === 401 && config.url !== 'auth/login') cerrarSesion()
    }
    const error = new Error(mensaje)
    error.status = resp ? resp.status : 0
    throw error
  }
}

export default {
  get: (url, params) => llamar({ method: 'get', url, params }),
  post: (url, data) => llamar({ method: 'post', url, data }),
  put: (url, data) => llamar({ method: 'put', url, data }),
  delete: (url) => llamar({ method: 'delete', url })
}
