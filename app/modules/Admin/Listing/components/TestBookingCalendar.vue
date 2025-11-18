<template>
  <v-container fluid>
    <v-row>
      <v-col>
        <v-toolbar flat>
          <v-btn variant="outlined" class="mr-4" color="grey-darken-2" @click="setToday">
            Сегодня
          </v-btn>

          <v-btn icon @click="prev">
            <v-icon>mdi-chevron-left</v-icon>
          </v-btn>

          <v-btn icon @click="next">
            <v-icon>mdi-chevron-right</v-icon>
          </v-btn>

          <v-toolbar-title>
            {{ calendarTitle }}
          </v-toolbar-title>

          <v-spacer></v-spacer>

          <v-select
            v-model="type"
            :items="typeOptions"
            item-title="label"
            item-value="value"
            variant="outlined"
            dense
            hide-details
            style="max-width: 150px"
          />
        </v-toolbar>

        <v-calendar
          ref="calendarRef"
          v-model="focus"
          :type="type"
          :events="events"
          :event-color="getEventColor"
          @click:event="showEvent"
          @change="updateRange"
        />
      </v-col>
    </v-row>

    <v-menu v-model="selectedOpen" :activator="selectedActivator" location="end" offset="16">
      <v-card min-width="300px">
        <v-toolbar :color="selectedEvent.color" dark>
          <v-toolbar-title>{{ selectedEvent.name }}</v-toolbar-title>
          <v-spacer />
          <v-btn icon @click="selectedOpen = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-toolbar>
        <v-card-text>
          {{ selectedEvent.details }}
        </v-card-text>
      </v-card>
    </v-menu>
  </v-container>
</template>

<script setup>
  import { ref } from 'vue';

  const calendarRef = ref(null);
  const focus = ref(new Date().toISOString().substr(0, 10));
  const type = ref('month');
  const typeOptions = [
    { value: 'day', label: 'День' },
    { value: 'week', label: 'Неделя' },
    { value: 'month', label: 'Месяц' },
    { value: '4day', label: '4 дня' },
  ];

  const events = ref([]);
  const selectedEvent = ref({});
  const selectedActivator = ref(null);
  const selectedOpen = ref(false);

  const calendarTitle = computed(() => {
    return calendarRef.value?.title ?? '';
  });

  function setToday() {
    focus.value = new Date().toISOString().substr(0, 10);
  }

  function prev() {
    calendarRef.value?.prev();
  }

  function next() {
    calendarRef.value?.next();
  }

  function showEvent({ event, nativeEvent }) {
    selectedEvent.value = event;
    selectedActivator.value = nativeEvent.currentTarget;
    selectedOpen.value = true;
  }

  function getEventColor(event) {
    return event.color;
  }

  function updateRange({ start, end }) {
    if (!start?.date || !end?.date) return;

    const min = new Date(`${start.date}T00:00:00`);
    const max = new Date(`${end.date}T23:59:59`);
    const days = (max - min) / 86400000;
    const count = Math.floor(Math.random() * 10) + days;

    const names = ['Meeting', 'Holiday', 'PTO', 'Event', 'Party'];
    const colors = ['blue', 'green', 'orange', 'red', 'cyan'];

    events.value = Array.from({ length: count }, () => {
      const startDate = new Date(min.getTime() + Math.random() * (max - min));
      const endDate = new Date(startDate.getTime() + 3600000);

      return {
        name: names[Math.floor(Math.random() * names.length)],
        start: startDate.toISOString(),
        end: endDate.toISOString(),
        color: colors[Math.floor(Math.random() * colors.length)],
        details: 'Some event detail',
      };
    });
  }
</script>
