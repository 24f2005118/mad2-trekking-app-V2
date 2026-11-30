const TrekOperations = {
    props: ['trek'],
    emits: ['updated', 'close'],

    data() {
        return {
            slotsInput: this.trek.available_slots,
            msg:        '',
            isError:    false,
            loading:    false
        };
    },

    watch: {
        trek(newTrek) {
            this.slotsInput = newTrek.available_slots;
            this.msg        = '';
            this.isError    = false;
        }
    },

    methods: {
        async updateSlots() {
            this.msg     = '';
            this.isError = false;
            this.loading = true;

            try {
                const response = await apiFetch('/staff/treks/' + this.trek.id + '/slots', {
                    method: 'PUT',
                    body:   JSON.stringify({ available_slots: Number(this.slotsInput) })
                });
                const data = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Failed to update slots.';
                    return;
                }

                this.msg = data.message;
                this.$emit('updated');
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        },

        async setOpenClose(newStatus) {
            this.msg     = '';
            this.isError = false;
            this.loading = true;

            try {
                const response = await apiFetch('/staff/treks/' + this.trek.id + '/open-close', {
                    method: 'PUT',
                    body:   JSON.stringify({ status: newStatus })
                });
                const data = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Failed to update status.';
                    return;
                }

                this.msg = data.message;
                this.$emit('updated');
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        },

        async setProgress(newStatus) {
            this.msg     = '';
            this.isError = false;
            this.loading = true;

            try {
                const response = await apiFetch('/staff/treks/' + this.trek.id + '/progress', {
                    method: 'PUT',
                    body:   JSON.stringify({ status: newStatus })
                });
                const data = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Failed to update progress.';
                    return;
                }

                this.msg = data.message;
                this.$emit('updated');
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        }
    },

    template: `
        <div class="card shadow-sm mt-4">
            <div class="card-header bg-dark text-white d-flex justify-content-between align-items-center">
                <span>Trek Operations: {{ trek.name }} (Current: {{ trek.status }})</span>
                <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
            </div>
            <div class="card-body">

                <div v-if="msg" :class="isError ? 'alert alert-danger' : 'alert alert-success'" class="py-2">
                    {{ msg }}
                </div>

                <div class="row g-4">
                    <div class="col-md-4">
                        <label class="form-label fw-bold">Update Available Slots</label>
                        <div class="input-group">
                            <input
                                type="number"
                                class="form-control"
                                v-model="slotsInput"
                                min="0"
                                :max="trek.total_slots"
                            >
                            <button class="btn btn-dark" @click="updateSlots" :disabled="loading">
                                Save
                            </button>
                        </div>
                        <small class="text-muted">
                            Total slots: {{ trek.total_slots }} | Booked: {{ trek.registered_count }}
                        </small>
                    </div>

                    <div class="col-md-4">
                        <label class="form-label fw-bold d-block">Booking Availability</label>
                        <div class="btn-group">
                            <button
                                class="btn btn-outline-success"
                                @click="setOpenClose('Open')"
                                :disabled="loading || trek.status === 'Open'"
                            >
                                Open Trek
                            </button>
                            <button
                                class="btn btn-outline-warning"
                                @click="setOpenClose('Closed')"
                                :disabled="loading || trek.status === 'Closed'"
                            >
                                Close Trek
                            </button>
                        </div>
                    </div>

                    <div class="col-md-4">
                        <label class="form-label fw-bold d-block">Trek Progress</label>
                        <div class="btn-group">
                            <button
                                class="btn btn-outline-primary"
                                @click="setProgress('Started')"
                                :disabled="loading || trek.status === 'Started'"
                            >
                                Started
                            </button>
                            <button
                                class="btn btn-outline-primary"
                                @click="setProgress('Ongoing')"
                                :disabled="loading || trek.status === 'Ongoing'"
                            >
                                Ongoing
                            </button>
                            <button
                                class="btn btn-outline-dark"
                                @click="setProgress('Completed')"
                                :disabled="loading || trek.status === 'Completed'"
                            >
                                Completed
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    `
};
