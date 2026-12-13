<template>
	<section class="top-bar">
		<PlayersList :players />
		<Chat />
	</section>

	<section class="content">
		<p>
			Game Code: <code>{{ roomId }}</code>
		</p>
		<button v-if="host === username" @click="startGame">Start Game</button>
	</section>
</template>
<script lang="ts">
import { Vue, Component, toNative } from "vue-facing-decorator";
import PlayersList from "./PlayersList.vue";
import { StartError } from "../common/constants.js";
import useStore from "./common/store.js";
import socket from "./common/socket.js";

@Component({ components: { PlayersList } })
class Lobby extends Vue {
	get username() {
		const state = useStore();
		return state.username;
	}
	get host() {
		const state = useStore();
		return state.room?.host;
	}
	get players() {
		const state = useStore();
		return state.room?.players ?? {};
	}
	get roomId() {
		const state = useStore();
		return state.room?.id;
	}

	startGame() {
		socket.emit("startGame", (error) => {
			if (typeof error === "number") alert(StartError[error]);
		});
	}
}
export default toNative(Lobby);
</script>
<style scoped>
.top-bar {
	display: flex;
	justify-content: space-between;
}

code {
	border: 1px solid #333;
	border-radius: 5px;
	background-color: #ccc;
	padding: 2px;
	color: #000;
	font-weight: bolder;
	font-size: 1.25em;
}

.content {
	margin: auto;
	width: 70%;
}

.content > * {
	width: 100%;
}
</style>
