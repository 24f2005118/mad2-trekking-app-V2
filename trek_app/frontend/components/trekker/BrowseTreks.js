const BrowseTreks = {
    data() {
        return {
            treks:      [],
            search:     '',
            difficulty: '',
            location:   '',
            duration:   '',
            loading:    false,
            msg:        '',
            isError:    false
        };
    },

    mounted() {
        this.loadTreks();
    },

    methods: {
        async loadTreks() {
            this.loading = true;
            this.msg     = '';
            this.isError = false;

            const params = [];
            if (this.search.trim())     params.push('search=' + encodeURIComponent(this.search.trim()));
            if (this.difficulty)        params.push('difficulty=' + encodeURIComponent(this.difficulty));
            if (this.location.trim())   params.push('location=' + encodeURIComponent(this.location.trim()));
            if (this.duration)          params.push('duration=' + encodeURIComponent(this.duration));

            const queryStr = params.length > 0 ? '?' + params.join('&') : '';

            try {
                const response = await apiFetch('/trekker/treks' + queryStr);
                const data     = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Failed to load treks.';
                    return;
                }

                this.treks = data;
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
            } finally {
                this.loading = false;
            }
        },

        resetFilters() {
            this.search     = '';
            this.difficulty = '';
            this.location   = '';
            this.duration   = '';
            this.loadTreks();
        },

        async bookTrek(trekId) {
            this.msg     = '';
            this.isError = false;

            try {
                const response = await apiFetch('/trekker/treks/' + trekId + '/book', {
                    method: 'POST'
                });
                const data = await response.json();

                if (!response.ok) {
                    this.isError = true;
                    this.msg     = data.error || 'Booking failed.';
                    return;
                }

                this.msg = data.message;
                this.loadTreks();
            } catch (err) {
                this.isError = true;
                this.msg     = 'Cannot connect to server.';
            }
        }
    },

    template: `
        <div>
            <h4 class="mb-3">Browse Open Treks</h4>

            <form class="card card-body bg-light mb-3" @submit.prevent="loadTreks">
                <div class="row g-2 align-items-end">
                    <div class="col-md-3">
                        <label class="form-label form-label-sm">Search</label>
                        <input type="text" class="form-control form-control-sm" v-model="search" placeholder="Trek name or location">
                    </div>
                    <div class="col-md-2">
                        <label class="form-label form-label-sm">Difficulty</label>
                        <select class="form-select form-select-sm" v-model="difficulty">
                            <option value="">All</option>
                            <option value="Easy">Easy</option>
                            <option value="Moderate">Moderate</option>
                            <option value="Hard">Hard</option>
                        </select>
                    </div>
                    <div class="col-md-3">
                        <label class="form-label form-label-sm">Location</label>
                        <input type="text" class="form-control form-control-sm" v-model="location" placeholder="e.g. Manali">
                    </div>
                    <div class="col-md-2">
                        <label class="form-label form-label-sm">Max Days</label>
                        <input type="number" class="form-control form-control-sm" v-model="duration" min="1" placeholder="e.g. 5">
                    </div>
                    <div class="col-md-2 d-flex gap-1">
                        <button type="submit" class="btn btn-dark btn-sm flex-grow-1">Filter</button>
                        <button type="button" class="btn btn-outline-secondary btn-sm" @click="resetFilters">Reset</button>
                    </div>
                </div>
            </form>

            <div v-if="msg" :class="isError ? 'alert alert-danger' : 'alert alert-success'" class="py-2">
                {{ msg }}
            </div>

            <div v-if="loading" class="text-muted">Loading treks...</div>

            <div v-if="!loading" class="table-responsive">
                <table class="table table-striped table-sm align-middle">
                    <thead class="table-dark">
                        <tr>
                            <th>Name</th>
                            <th>Location</th>
                            <th>Difficulty</th>
                            <th>Duration</th>
                            <th>Start Date</th>
                            <th>Slots Left</th>
                            <th>Price</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="treks.length === 0">
                            <td colspan="8" class="text-center text-muted">No open treks found.</td>
                        </tr>
                        <tr v-for="trek in treks" :key="trek.id">
                            <td>
                                <strong>{{ trek.name }}</strong>
                                <div v-if="trek.description" class="small text-muted">{{ trek.description }}</div>
                            </td>
                            <td>{{ trek.location }}</td>
                            <td>{{ trek.difficulty }}</td>
                            <td>{{ trek.duration_days }} day(s)</td>
                            <td>{{ trek.start_date }}</td>
                            <td>{{ trek.available_slots }} / {{ trek.total_slots }}</td>
                            <td>&#8377;{{ trek.price }}</td>
                            <td>
                                <button
                                    class="btn btn-dark btn-sm"
                                    :disabled="trek.available_slots <= 0"
                                    @click="bookTrek(trek.id)"
                                >
                                    {{ trek.available_slots > 0 ? 'Book' : 'Full' }}
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `
};
