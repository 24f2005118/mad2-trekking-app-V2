const ParticipantsList = {
    props: ['trek'],
    emits: ['close'],

    data() {
        return {
            participants: [],
            loading:      false,
            error:        ''
        };
    },

    mounted() {
        this.loadParticipants();
    },

    watch: {
        trek() {
            this.loadParticipants();
        }
    },

    methods: {
        async loadParticipants() {
            this.loading      = true;
            this.error        = '';
            this.participants = [];

            try {
                const response = await apiFetch('/staff/treks/' + this.trek.id + '/participants');
                const data     = await response.json();

                if (!response.ok) {
                    this.error = data.error || 'Failed to load participants.';
                    return;
                }

                this.participants = data;
            } catch (err) {
                this.error = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        },

        statusClass(status) {
            if (status === 'Booked')    return 'badge bg-success';
            if (status === 'Cancelled') return 'badge bg-danger';
            if (status === 'Completed') return 'badge bg-dark';
            return 'badge bg-secondary';
        }
    },

    template: `
        <div class="card shadow-sm mt-4">
            <div class="card-header bg-dark text-white d-flex justify-content-between align-items-center">
                <span>Participants: {{ trek.name }}</span>
                <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
            </div>
            <div class="card-body">

                <div v-if="loading" class="text-muted">Loading participants...</div>
                <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

                <div v-if="!loading && !error" class="table-responsive">
                    <table class="table table-striped table-sm align-middle mb-0">
                        <thead class="table-dark">
                            <tr>
                                <th>Booking ID</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Booking Date</th>
                                <th>Booking Status</th>
                                <th>Payment Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-if="participants.length === 0">
                                <td colspan="7" class="text-center text-muted">No participants yet.</td>
                            </tr>
                            <tr v-for="p in participants" :key="p.booking_id">
                                <td>{{ p.booking_id }}</td>
                                <td>{{ p.name }}</td>
                                <td>{{ p.email }}</td>
                                <td>{{ p.phone }}</td>
                                <td>{{ p.booking_date }}</td>
                                <td><span :class="statusClass(p.booking_status)">{{ p.booking_status }}</span></td>
                                <td>
                                    <span :class="p.payment_status === 'Paid' ? 'badge bg-success' : 'badge bg-warning text-dark'">
                                        {{ p.payment_status }}
                                    </span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

            </div>
        </div>
    `
};
