const StaffDashboard = {
    components: {
        TrekOperations,
        ParticipantsList
    },

    data() {
        return {
            treks:        [],
            selectedTrek: null,
            activePanel:  '',
            loading:      false,
            error:        ''
        };
    },

    mounted() {
        this.loadTreks();
    },

    methods: {
        async loadTreks() {
            this.loading = true;
            this.error   = '';

            try {
                const response = await apiFetch('/staff/treks');
                const data     = await response.json();

                if (!response.ok) {
                    this.error = data.error || 'Failed to load assigned treks.';
                    return;
                }

                this.treks = data;

                if (this.selectedTrek) {
                    const updated = this.treks.find(t => t.id === this.selectedTrek.id);
                    if (updated) {
                        this.selectedTrek = updated;
                    }
                }
            } catch (err) {
                this.error = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        },

        openOperations(trek) {
            this.selectedTrek = trek;
            this.activePanel  = 'operations';
        },

        openParticipants(trek) {
            this.selectedTrek = trek;
            this.activePanel  = 'participants';
        },

        closePanel() {
            this.selectedTrek = null;
            this.activePanel  = '';
        },

        statusClass(status) {
            const map = {
                'Pending':   'badge bg-secondary',
                'Approved':  'badge bg-info text-dark',
                'Open':      'badge bg-success',
                'Closed':    'badge bg-warning text-dark',
                'Started':   'badge bg-primary',
                'Ongoing':   'badge bg-primary',
                'Completed': 'badge bg-dark'
            };
            return map[status] || 'badge bg-secondary';
        }
    },

    template: `
        <div class="container mt-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h3 class="mb-0">Staff Dashboard — My Assigned Treks</h3>
                <button class="btn btn-outline-dark btn-sm" @click="loadTreks">Refresh</button>
            </div>

            <div v-if="loading" class="text-muted">Loading treks...</div>
            <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

            <div class="table-responsive">
                <table class="table table-striped table-sm align-middle">
                    <thead class="table-dark">
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Location</th>
                            <th>Difficulty</th>
                            <th>Start Date</th>
                            <th>Slots (Avail / Total)</th>
                            <th>Registered</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="!loading && treks.length === 0">
                            <td colspan="9" class="text-center text-muted">No treks assigned to you yet.</td>
                        </tr>
                        <tr v-for="trek in treks" :key="trek.id">
                            <td>{{ trek.id }}</td>
                            <td>{{ trek.name }}</td>
                            <td>{{ trek.location }}</td>
                            <td>{{ trek.difficulty }}</td>
                            <td>{{ trek.start_date }}</td>
                            <td>{{ trek.available_slots }} / {{ trek.total_slots }}</td>
                            <td><strong>{{ trek.registered_count }}</strong></td>
                            <td><span :class="statusClass(trek.status)">{{ trek.status }}</span></td>
                            <td>
                                <button class="btn btn-sm btn-outline-dark me-1" @click="openOperations(trek)">
                                    Operations
                                </button>
                                <button class="btn btn-sm btn-outline-primary" @click="openParticipants(trek)">
                                    Participants
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <TrekOperations
                v-if="selectedTrek && activePanel === 'operations'"
                :trek="selectedTrek"
                @updated="loadTreks"
                @close="closePanel"
            />

            <ParticipantsList
                v-if="selectedTrek && activePanel === 'participants'"
                :trek="selectedTrek"
                @close="closePanel"
            />
        </div>
    `
};
