const App = {

    data() {
        return {
            authState: authState
        };
    },

    methods: {
        logout() {
            localStorage.removeItem('token');
            localStorage.removeItem('role');
            localStorage.removeItem('name');

            authState.token = '';
            authState.role  = '';
            authState.name  = '';

            this.$router.push('/login');
        }
    },

    template: `
        <div>
            <nav class="navbar navbar-expand-lg navbar-dark bg-dark sticky-top px-4">
                <router-link class="navbar-brand fw-bold" to="/">TrekApp</router-link>
                <div class="ms-auto d-flex align-items-center gap-3">
                    <template v-if="!authState.token">
                        <router-link class="nav-link text-white fw-semibold" to="/login">Log In</router-link>
                        <router-link class="btn btn-success btn-sm fw-bold px-3" to="/register">Register</router-link>
                    </template>
                    <template v-else>
                        <router-link class="nav-link text-white fw-semibold" :to="'/' + authState.role">Dashboard</router-link>
                        <span class="text-white">👤 {{ authState.name }}</span>
                        <button class="btn btn-danger btn-sm fw-bold px-3" @click="logout">Log Out</button>
                    </template>
                </div>
            </nav>
            <router-view></router-view>
        </div>
    `
};

const app = Vue.createApp(App);
app.use(router);
app.mount('#app');
