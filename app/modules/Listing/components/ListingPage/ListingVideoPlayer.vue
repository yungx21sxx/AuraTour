<script setup lang="ts">

	import 'video.js/dist/video-js.css';
	import useListing from "~/modules/Listing/composables/useListing";
	import {VideoPlayer} from "@videojs-player/vue";
	import {mdiVideo} from "@mdi/js";
	
	const {listing} = useListing();
	const loaded = ref(false);
	
	onMounted(() => {
		loaded.value = true;
	});


</script>

<template>
	<div class="listing-block">
		<h2 class="info__title mb-4">Видео объекта</h2>
		<v-expansion-panels>
			<v-expansion-panel
				v-for="video of listing.videos"
				:key="video"
				elevation="0"
			>
				<v-expansion-panel-title>
					<div>
						<div class="mb-2 text-xl font-500">{{video.title}}</div>
						<p class="mb-4">{{video.formatedDuration}}</p>
						<v-btn :prepend-icon="mdiVideo" variant="outlined">Смотреть</v-btn>
					</div>
				</v-expansion-panel-title>
				<v-expansion-panel-text>
					<video-player
						aspect-ratio="16:9"
						:src="video.url"
						preload="auto"
						class="player"
						controls
						:loop="true"
						:volume="0.6"
					>
					</video-player>
				</v-expansion-panel-text>
			</v-expansion-panel>
		</v-expansion-panels>
		
	</div>
</template>

<style scoped lang="scss">

	.player {
		width: 100%;
		height: 400px;
	}
	
	
</style>