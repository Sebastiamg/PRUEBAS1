import { reject } from "core-js/fn/promise";

export default {
    data() {
      return {
        mixin_IdInicioFormatoNew: [],
      };
    },
    methods: {
      // mostrarCarga = false: quien llama gestiona su propio bloqueo de pantalla (Main.vue)
      async mixin_FormatoNewId(mostrarCarga = true) {
        let me = this;
        return new Promise((resolve, reject) => {
        if (mostrarCarga) me.$vs.loading();
        return this.$http
            .get(this.$server_url + 'Gettablaconfiguracionparanuevoformato')
            .then(res => {
                // Usamos map para crear un nuevo array con solo los campos que necesitamos
                me.mixin_IdInicioFormatoNew = res.data.map(item => ({
                nombre: item.nombre,
                minimo: item.minimo,
                }));

                // Almacena el array en localStorage como JSON
                localStorage.setItem(
                    'mixin_IdInicioFormatoNew',
                    JSON.stringify(me.mixin_IdInicioFormatoNew)
                );
                if (mostrarCarga) me.$vs.loading.close();
                resolve();
            })
            .catch(err => {
                console.log(err);
                if (mostrarCarga) me.$vs.loading.close();
                reject(err);
                throw err; // Lanza el error para que pueda ser manejado en `mounted`
            });
        });
      },
    },
  };