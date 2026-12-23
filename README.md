# front_prolipa
Frontend de la Plataforma Prolipa

Variables globales
Desarrollo Vue.prototype.$server_url = "http://localhost:8000/"
Produccion Vue.prototype.$server_url = "https://server1.prolipadigital.com.ec/"
Servidor de Archivos Vue.prototype.$data_url = "https://data.prolipadigital.com.ec/"
Axios this.$http
Test

Comandos (desde E7, 22-dic-2026, el proyecto usa Vite; ver MIGRACION-VITE.md)
- npm run serve: servidor de desarrollo de Vite en el puerto 8080
- npm run build: build de produccion con Vite, salida en dist/
- npm run preview: sirve el build en el puerto 8080
- Vue CLI y webpack se retiraron el 22-dic-2026 (E8); ver MIGRACION-VITE.md y GUIA-MIGRAR-REAL-A-VITE.md
- Requiere Node ^20.19 o >=22.12 (Vite 7)

#instalacion de ckeditor 2026-05-13
npm install ckeditor4-vue@2.3.0 --legacy-peer-deps