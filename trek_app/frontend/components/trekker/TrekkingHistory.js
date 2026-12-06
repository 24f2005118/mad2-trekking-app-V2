const TrekkingHistory = {
    data() {
        return {
            records:      [],
            statusFilter: 'Completed',
            loading:      false,
            error:        ''
        };
    },

    mounted() {
        this.loadHistory();
    },

    methods: {
        async loadHistory() {
            this.loading = true;
            this.error   = '';

            let path = '/trekker/history';
            if (this.statusFilter) {
                path = path + '?status=' + encodeURIComponent(this.statusFilter);
            }

            try {
                const response = await apiFetch(path);
                const data     = await response.json();

                if (!response.ok) {
                    this.error = data.error || 'Failed to load trekking history.';
                    return;
                }

                this.records = data;
            } catch (err) {
                this.error = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        },

        bookingBadge(status) {
            if (status === 'Booked')    return 'badge bg-success';
            if (status === 'Cancelled') return 'badge bg-danger';
            if (status === 'Completed') return 'badge bg-dark';
            return 'badge bg-secondary';
        },

        trekBadge(status) {
            if (status === 'Open')      return 'badge bg-success';
            if (status === 'Closed')    return 'badge bg-warning text-dark';
            if (status === 'Started' || status === 'Ongoing') return 'badge bg-primary';
            if (status === 'Completed') return 'badge bg-dark';
            return 'badge bg-secondary';
        }
    },

    template: `
        <div>
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h4 class="mb-0">Trekking History</h4>
                <div class="d-flex align-items-center gap-2">
                    <select class="form-select form-select-sm" style="width:150px" v-model="statusFilter" @change="loadHistory">
                        <option value="Completed">Completed Only</option>
                        <option value="">All Records</option>
                        <option value="Cancelled">Cancelled</option>
                    </select>
                    <button class="btn btn-outline-dark btn-sm" @click="loadHistory">Refresh</button>
                </div>
            </div>

            <div v-if="loading" class="text-muted">Loading history...</div>
            <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

            <div v-if="!loading && !error" class="table-responsive">
                <table class="table table-striped table-sm align-middle">
                    <thead class="table-dark">
                        <tr>
                            <th>Booking ID</th>
                            <th>Trek</th>
                            <th>Location</th>
                            <th>Difficulty</th>
                            <th>Start Date</th>
                            <th>Duration</th>
                            <th>Booking Date</th>
                            <th>Trek Status</th>
                            <th>Booking Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="records.length === 0">
                            <td colspan="9" class="text-center text-muted">No trekking history records found.</td>
                        </tr>
                        <tr v-for="r in records" :key="r.id">
                            <td>{{ r.id }}</td>
                            <td>{{ r.trek_name }}</td>
                            <td>{{ r.location }}</td>
                            <td>{{ r.difficulty }}</td>
                            <td>{{ r.start_date }}</td>
                            <td>{{ r.duration_days }} day(s)</td>
                            <td>{{ r.booking_date }}</td>
                            <td><span :class="trekBadge(r.trek_status)">{{ r.trek_status }}</span></td>
                            <td><span :class="bookingBadge(r.booking_status)">{{ r.booking_status }}</span></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `
};
