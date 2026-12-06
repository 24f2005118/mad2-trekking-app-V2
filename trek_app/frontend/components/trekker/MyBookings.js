const MyBookings = {
    data() {
        return {
            bookings: [],
            loading:  false,
            msg:      '',
            isError:  false
        };
    },

    mounted() {
        this.loadBookings();
    },

    methods: {
        async loadBookings() {
            this.loading = true;
            this.msg     = '';
            this.isError = false;

            try {
                const response = await apiFetch('/trekker/bookings');
                const data     = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Failed to load bookings.';
                    return;
                }

                this.bookings = data;
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        },

        canCancel(b) {
            if (b.booking_status !== 'Booked') {
                return false;
            }
            if (b.trek_status === 'Started' || b.trek_status === 'Ongoing' || b.trek_status === 'Completed') {
                return false;
            }
            return true;
        },

        async cancelBooking(bookingId) {
            if (!confirm('Are you sure you want to cancel this booking?')) {
                return;
            }
            this.msg     = '';
            this.isError = false;

            try {
                const response = await apiFetch('/trekker/bookings/' + bookingId + '/cancel', {
                    method: 'PUT'
                });
                const data = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Failed to cancel booking.';
                    return;
                }

                this.msg = data.message;
                this.loadBookings();
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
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
                <h4 class="mb-0">My Bookings</h4>
                <button class="btn btn-outline-dark btn-sm" @click="loadBookings">Refresh</button>
            </div>

            <div v-if="msg" :class="isError ? 'alert alert-danger' : 'alert alert-success'" class="py-2">
                {{ msg }}
            </div>

            <div v-if="loading" class="text-muted">Loading bookings...</div>

            <div v-if="!loading" class="table-responsive">
                <table class="table table-striped table-sm align-middle">
                    <thead class="table-dark">
                        <tr>
                            <th>Booking ID</th>
                            <th>Trek</th>
                            <th>Location</th>
                            <th>Start Date</th>
                            <th>Price</th>
                            <th>Trek Status</th>
                            <th>Booking Date</th>
                            <th>Booking Status</th>
                            <th>Payment</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="bookings.length === 0">
                            <td colspan="10" class="text-center text-muted">You have not booked any treks yet.</td>
                        </tr>
                        <tr v-for="b in bookings" :key="b.id">
                            <td>{{ b.id }}</td>
                            <td>{{ b.trek_name }}</td>
                            <td>{{ b.location }}</td>
                            <td>{{ b.start_date }}</td>
                            <td>&#8377;{{ b.price }}</td>
                            <td><span :class="trekBadge(b.trek_status)">{{ b.trek_status }}</span></td>
                            <td>{{ b.booking_date }}</td>
                            <td><span :class="bookingBadge(b.booking_status)">{{ b.booking_status }}</span></td>
                            <td>
                                <span :class="b.payment_status === 'Paid' ? 'badge bg-success' : 'badge bg-warning text-dark'">
                                    {{ b.payment_status }}
                                </span>
                            </td>
                            <td>
                                <button
                                    v-if="canCancel(b)"
                                    class="btn btn-outline-danger btn-sm"
                                    @click="cancelBooking(b.id)"
                                >
                                    Cancel
                                </button>
                                <span v-else class="text-muted small">-</span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `
};
