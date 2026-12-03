<template>
	<div class="player" :class="{ active }">
		<img :src="avatar" :alt="`${player.username}'s avatar`" @click="nextAvatar" />
		<p>
			{{ player.username }} <span class="score" v-if="scores">{{ player.score }}</span>
			<span class="tiles-wrapper" v-if="deckLength === 0">
				-
				<span class="tiles">
					{{ player.tiles }} {{ player.tiles === 1 ? "tile" : "tiles" }} left
				</span>
			</span>
		</p>
	</div>
</template>
<script lang="ts">
import { Vue, Prop, Component, toNative } from "vue-facing-decorator";
import type { Player } from "../common/types";
import useStore from "./common/store.ts";
import socket from "./common/socket.ts";
import { StartError } from "../common/constants.ts";

@Component
class PlayerCard extends Vue {
	@Prop({ default: false }) scores!: boolean;
	@Prop({ default: false }) active!: boolean;
	@Prop({ required: true }) player!: Player;

	get avatar() {
		return `/assets/avatar.svg?${new URLSearchParams({
			seed: this.player.seed ?? this.player.username,
		})}`;
	}

	nextAvatar() {
		const state = useStore();
		if (state.status === "started" || state.username !== this.player.username) return;

		this.player.seed = Math.random().toString();
		socket.emit("updateAvatar", this.player.seed, (response) => {
			if (response) alert(StartError[response]);
		});
	}

	get deckLength() {
		const state = useStore();
		return state.deckLength;
	}
}
export default toNative(PlayerCard);
</script>
<style scoped>
.player {
	display: flex;
	flex-direction: column;
	flex-wrap: nowrap;
	justify-content: space-around;
	align-items: center;
	margin: 0 5px;
	border-radius: 10px;
	background: #555;
	padding: 5px;
	width: 200px;
	height: 140px;
	color: white;
}

.active {
	background-color: rgb(43, 43, 43);
}

img {
	width: 90px;
	height: 90px;
}

p {
	margin: 0;
	text-align: center;
}

.score {
	display: inline-flex;
	justify-content: center;
	align-items: center;
	border-radius: 25px;
	background-color: orange;
	padding: 0 5px;
	color: #000;
}

.tiles {
	border-radius: 5px;
	background: orangered;
	padding: 0 5px;
}
.tiles-wrapper {
	white-space: nowrap;
}
</style>
