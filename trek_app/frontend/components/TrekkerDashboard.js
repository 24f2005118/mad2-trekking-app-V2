const TrekkerDashboard = {
    components: {
        BrowseTreks,
        MyBookings,
        TrekkingHistory,
        ProfilePage
    },

    data() {
        return {
            currentTab: 'BrowseTreks'
        };
    },

    methods: {
        goTo(tab) {
            this.currentTab = tab;
        }
    },

    template: `
        <div class="d-flex">
            <div class="bg-dark text-white" style="width:210px; min-height:calc(100vh - 56px); flex-shrink:0">
                <div class="p-3">
                    <p class="text-uppercase text-muted small mb-2 mt-1">Trekker Panel</p>
                    <div class="list-group list-group-flush">
                        <button @click="goTo('BrowseTreks')"
                            class="list-group-item list-group-item-action border-0 py-2"
                            :class="currentTab === 'BrowseTreks' ? 'active' : 'text-white bg-transparent'">
                            Browse Treks
                        </button>
                        <button @click="goTo('MyBookings')"
                            class="list-group-item list-group-item-action border-0 py-2"
                            :class="currentTab === 'MyBookings' ? 'active' : 'text-white bg-transparent'">
                            My Bookings
                        </button>
                        <button @click="goTo('TrekkingHistory')"
                            class="list-group-item list-group-item-action border-0 py-2"
                            :class="currentTab === 'TrekkingHistory' ? 'active' : 'text-white bg-transparent'">
                            History
                        </button>
                        <button @click="goTo('ProfilePage')"
                            class="list-group-item list-group-item-action border-0 py-2"
                            :class="currentTab === 'ProfilePage' ? 'active' : 'text-white bg-transparent'">
                            My Profile
                        </button>
                    </div>
                </div>
            </div>

            <div class="flex-grow-1 p-4">
                <component :is="currentTab"></component>
            </div>
        </div>
    `
};
