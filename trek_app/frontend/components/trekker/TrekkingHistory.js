const TrekkingHistory = {
    data() {
        return {
            records:        [],
            statusFilter:   'Completed',
            loading:        false,
            error:          '',
            exporting:      false,
            exportMsg:      '',
            exportError:    '',
            exportFilename: '',
            pollTimer:      null
        };
    },

    mounted() {
        this.loadHistory();
    },

    beforeUnmount() {
        if (this.pollTimer) {
            clearInterval(this.pollTimer);
        }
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

        async startExport() {
            this.exporting      = true;
            this.exportMsg      = 'Starting CSV export...';
            this.exportError    = '';
            this.exportFilename = '';

            if (this.pollTimer) {
                clearInterval(this.pollTimer);
                this.pollTimer = null;
            }

            try {
                const response = await apiFetch('/export', { method: 'POST' });
                const data     = await response.json();

                if (!response.ok) {
                    this.exportError = data.error || 'Failed to start export.';
                    this.exportMsg   = '';
                    this.exporting   = false;
                    return;
                }

                this.exportMsg = 'Exporting CSV in background...';
                const taskId   = data.task_id;

                this.pollTimer = setInterval(() => {
                    this.checkExportStatus(taskId);
                }, 1000);
            } catch (err) {
                this.exportError = 'Cannot connect to server.';
                this.exportMsg   = '';
                this.exporting   = false;
            }
        },

        async checkExportStatus(taskId) {
            try {
                const response = await apiFetch('/export/status/' + taskId);
                const data     = await response.json();

                if (data.state === 'SUCCESS') {
                    clearInterval(this.pollTimer);
                    this.pollTimer      = null;
                    this.exporting      = false;
                    this.exportFilename = data.filename;
                    this.exportMsg      = data.notification || 'CSV export is ready!';
                } else if (data.state === 'FAILURE') {
                    clearInterval(this.pollTimer);
                    this.pollTimer   = null;
                    this.exporting   = false;
                    this.exportMsg   = '';
                    this.exportError = data.error || 'CSV export failed.';
                }
            } catch (err) {
                clearInterval(this.pollTimer);
                this.pollTimer   = null;
                this.exporting   = false;
                this.exportMsg   = '';
                this.exportError = 'Error checking export status.';
            }
        },

        async downloadCsv() {
            if (!this.exportFilename) return;

            try {
                const response = await fetch(BASE_URL + '/export/download/' + encodeURIComponent(this.exportFilename), {
                    headers: {
                        'Authorization': 'Bearer ' + authState.token
                    }
                });

                if (!response.ok) {
                    this.exportError = 'Failed to download CSV file.';
                    return;
                }

                const blob = await response.blob();
                const url  = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href     = url;
                link.download = this.exportFilename;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.URL.revokeObjectURL(url);
            } catch (err) {
                this.exportError = 'Cannot download CSV file.';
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
                    <button class="btn btn-dark btn-sm" @click="startExport" :disabled="exporting">
                        {{ exporting ? 'Exporting...' : 'Export CSV' }}
                    </button>
                    <button class="btn btn-outline-dark btn-sm" @click="loadHistory">Refresh</button>
                </div>
            </div>

            <div v-if="exportMsg" class="alert alert-info py-2 d-flex justify-content-between align-items-center">
                <span>{{ exportMsg }}</span>
                <button v-if="exportFilename" class="btn btn-success btn-sm" @click="downloadCsv">
                    Download CSV
                </button>
            </div>
            <div v-if="exportError" class="alert alert-danger py-2">{{ exportError }}</div>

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
