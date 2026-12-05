const ProfilePage = {
    data() {
        return {
            name:    '',
            email:   '',
            phone:   '',
            loading: false,
            saving:  false,
            msg:     '',
            isError: false
        };
    },

    mounted() {
        this.loadProfile();
    },

    methods: {
        async loadProfile() {
            this.loading = true;
            this.msg     = '';
            this.isError = false;

            try {
                const response = await apiFetch('/trekker/profile');
                const data     = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Failed to load profile.';
                    return;
                }

                this.name  = data.name;
                this.email = data.email;
                this.phone = data.phone || '';
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        },

        async saveProfile() {
            this.msg     = '';
            this.isError = false;
            this.saving  = true;

            try {
                const response = await apiFetch('/trekker/profile', {
                    method: 'PUT',
                    body:   JSON.stringify({
                        name:  this.name,
                        phone: this.phone
                    })
                });
                const data = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Failed to update profile.';
                    return;
                }

                this.msg = data.message;
                localStorage.setItem('name', data.name);
                authState.name = data.name;
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
            } finally {
                this.saving = false;
            }
        }
    },

    template: `
        <div>
            <h4 class="mb-3">My Profile</h4>

            <div v-if="loading" class="text-muted">Loading profile...</div>

            <div v-if="!loading" class="card shadow-sm" style="max-width: 480px;">
                <div class="card-body">
                    <div v-if="msg" :class="isError ? 'alert alert-danger' : 'alert alert-success'" class="py-2">
                        {{ msg }}
                    </div>

                    <form @submit.prevent="saveProfile">
                        <div class="mb-3">
                            <label class="form-label">Email</label>
                            <input type="email" class="form-control" :value="email" disabled>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Full Name *</label>
                            <input type="text" class="form-control" v-model="name" required>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Phone</label>
                            <input type="tel" class="form-control" v-model="phone" placeholder="10-digit phone number">
                        </div>
                        <button type="submit" class="btn btn-dark" :disabled="saving">
                            {{ saving ? 'Saving...' : 'Save Changes' }}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    `
};
