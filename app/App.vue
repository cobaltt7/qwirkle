<template>
	<TitleBar />
	<main>
		<Home v-if="!status" />
		<Lobby v-else-if="status === 'joined'" />
		<Game v-else-if="status === 'started'" />
		<Leaderboard v-else />
	</main>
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

@Component({ components: { Game, Home, Leaderboard, Lobby, TitleBar } })
class App extends Vue {
	get status() {
		const store = useStore();
		return store.status;
	}

	@Hook mounted() {
		socket.connect();
	}
}
export default toNative(App);
</script>
<style scoped>
main {
	padding-top: 20px;
}
</style>
