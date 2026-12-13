<template>
	<div class="chat">
		<p class="message" v-for="message in messages" :class="{ system: message.system }">
			<b class="author">
				<img :src="message.avatar" :alt="`${message.author}'s avatar`" />
				{{ message.author }}:
			</b>
			{{ message.content }}
			<img
				v-for="_ in message.qwirkles"
				draggable="false"
				alt="🌟"
				src="https://cdn.jsdelivr.net/npm/@discordapp/twemoji@14.0.2/dist/svg/1f31f.svg"
			/>
		</p>
		<input type="text" @keydown="sendMessage" />
	</div>
</template>
<script lang="ts">
import { Component, Vue, toNative } from "vue-facing-decorator";

import useStore from "./common/store.js";
import socket from "./common/socket.ts";
import { PlaceError } from "../common/constants.ts";

@Component({ components: {} })
class Chat extends Vue {
	get messages() {
		const state = useStore();

		return state.chatMessages.map((message) => {
			const player = state.room?.players[message.author];
			return {
				...message,
				avatar: `/assets/avatar.svg?${new URLSearchParams({
					seed: player?.seed ?? message.author,
				})}`,
			};
		});
	}

	sendMessage(event: KeyboardEvent) {
		if (event.key !== "Enter") return;
		const target = event.target;
		if (!(target instanceof HTMLInputElement)) return;
		socket.emit("chatMessage", target.value, (response) => {
			if (typeof response === "number") return alert(PlaceError[response]);
			target.value = "";
		});
	}
}
export default toNative(Chat);
</script>
<style scoped>
.chat {
	margin-bottom: 20px;
	padding-bottom: 10px;
	width: 350px;
	height: 150px;
	overflow: auto;
}

.chat > * {
	width: 100%;
	height: 20px;
	overflow-anchor: none;
}

.chat input {
	overflow-anchor: auto;
}

.system {
	font-style: italic;
}

.system img {
	transform: skew(-10deg);
	margin: 0 -2px 0 2px;
}
</style>
