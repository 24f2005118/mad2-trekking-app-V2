const HomePage = {
    data() {
        return {
            authState: authState
        };
    },

    computed: {
        dashboardRoute() {
            if (this.authState.role === 'admin') return '/admin';
            if (this.authState.role === 'staff') return '/staff';
            return '/trekker';
        }
    },

    template: `
        <div class="bg-light d-flex flex-column min-vh-100">
            <header class="hero-section text-center">
                <div class="container">
                    <h1 class="display-3 fw-bold mb-4">Discover Your Next Adventure</h1>
                    <p class="lead mb-5 fs-4">Join our Trekking Management Application to explore, book, and manage your mountain treks with ease.</p>
                    <div>
                        <template v-if="authState.token">
                            <router-link :to="dashboardRoute" class="btn btn-primary btn-lg px-5 py-3 me-md-3 mb-3 mb-md-0 fw-bold shadow">
                                Go to Dashboard
                            </router-link>
                        </template>
                        <template v-else>
                            <router-link to="/register" class="btn btn-success btn-lg px-5 py-3 me-md-3 mb-3 mb-md-0 fw-bold shadow">
                                Start Exploring
                            </router-link>
                            <router-link to="/login" class="btn btn-outline-light btn-lg px-5 py-3 fw-bold shadow">
                                Log In
                            </router-link>
                        </template>
                    </div>
                </div>
            </header>

            <section class="container my-5 py-5 flex-grow-1">
                <div class="row justify-content-center text-center">
                    <div class="col-md-4 mb-4">
                        <div class="card h-100 shadow-sm border-0 feature-card p-4">
                            <div class="card-body">
                                <h3 class="fw-bold text-success mb-3">Explore</h3>
                                <p class="text-muted">Browse through a variety of scenic treks with different difficulty levels tailored for you.</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4 mb-4">
                        <div class="card h-100 shadow-sm border-0 feature-card p-4">
                            <div class="card-body">
                                <h3 class="fw-bold text-primary mb-3">Book Easily</h3>
                                <p class="text-muted">Secure your spot in upcoming treks and manage your bookings effortlessly.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <footer class="bg-dark text-white text-center py-4 mt-auto">
                <div class="container">
                    <p class="mb-0 text-secondary">&copy; 2026 Trekking Management Application (IITM MAD 2). All Rights Reserved.</p>
                </div>
            </footer>
        </div>
    `
};
