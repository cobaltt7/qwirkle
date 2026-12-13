<template>
	<section v-if="text" :class @animationend="hide">
		<h1>{{ text }}</h1>
	</section>
</template>
<script lang="ts">
import { Vue, Component, toNative, Hook } from "vue-facing-decorator";
import PlayersList from "./PlayersList.vue";
import { watch } from "vue";
import useStore from "./common/store.ts";

@Component({ components: { PlayersList } })
class Lobby extends Vue {
	text = "";
	class = "";

	@Hook mounted() {
		const state = useStore();

		watch(
			() => state.disconnected,
			(disconnected, previous) => {
				if (disconnected) this.text = "Reconnecting...";
				else if (previous) {
					this.text = "Connected!";
					this.class = "fade-out";
				}
			},
		);
	}

	hide() {
		this.text = "";
		this.class = "";
	}
}
export default toNative(Lobby);
</script>
<style scoped>
section {
	display: flex;
	position: fixed;
	top: 0;
	left: 0;
	justify-content: center;
	align-items: center;
	z-index: 100;
	background-color: #000c;
	width: 100vw;
	height: 100vh;
}

h1 {
	color: white;
	font-size: 400%;
}

.fade-out {
	animation: fade-out 3s ease-out forwards;
}

@keyframes fade-out {
	from {
		background-color: #000c;
	}
	to {
		background-color: #0000;
	}
}
</style>
