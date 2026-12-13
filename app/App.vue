<template>
	<TitleBar />
	<main>
		<Home v-if="!status" />
		<Lobby v-else-if="status === 'joined'" />
		<Game v-else-if="status === 'started'" />
		<Leaderboard v-else />
	</main>
	<Overlay />
</template>
<script lang="ts">
import { Component, Hook, Vue, toNative } from "vue-facing-decorator";

import Game from "./Game.vue";
import Home from "./Home.vue";
import TitleBar from "./TitleBar.vue";
import Lobby from "./Lobby.vue";
import Leaderboard from "./Leaderboard.vue";
import useStore from "./common/store.js";
import socket from "./common/socket.js";
import Overlay from "./Overlay.vue";

@Component({ components: { Game, Home, Leaderboard, Lobby, Overlay, TitleBar } })
class App extends Vue {
	get status() {
		const state = useStore();
		return state.status;
	}

	@Hook mounted() {
		socket.connect();
	}
}
export default toNative(App);
</script>
<style scoped>
main {
	display: flex;
	flex-direction: column;
	padding-top: 20px;
}
</style>
