<template>
	<section class="manage">
		<button type="button" @click="createRoomDialog.showModal()">
			<h2>Create New Room</h2>
		</button>
		<button type="button" @click="joinRoomDialog.showModal()">
			<h2>Join Room</h2>
		</button>
	</section>

	<dialog ref="createRoomDialog">
		<form method="dialog" @submit="createOrJoin">
			<h3>Create a room</h3>
			<input
				name="username"
				type="text"
				placeholder="Username"
				required
				:value="defaultUsername"
			/>
			<button type="submit">Create</button>
		</form>
	</dialog>

	<dialog ref="joinRoomDialog">
		<form method="dialog" @submit="createOrJoin">
			<h3>Join private room</h3>
			<input name="room" placeholder="Room ID" required :value="defaultRoom" />
			<input
				name="username"
				type="text"
				placeholder="Username"
				required
				:value="defaultUsername"
			/>
			<button type="submit">Join</button>
		</form>
	</dialog>
</template>
<script lang="ts">
import { Vue, Component, Ref, Hook, toNative } from "vue-facing-decorator";
import { ROOM_PARAMETER, JoinError } from "../common/constants.js";
import useStore from "./common/store.js";
import socket from "./common/socket.js";
import { PublicRoom } from "../common/types.js";

@Component
class Home extends Vue {
	defaultUsername: string | null = null;
	defaultRoom: string | null = null;

	@Ref readonly createRoomDialog!: HTMLDialogElement;
	@Ref readonly joinRoomDialog!: HTMLDialogElement;

	@Hook mounted() {
		const state = useStore();
		this.defaultUsername = state.username;
		this.defaultRoom = new URL(location.href).searchParams.get(ROOM_PARAMETER);
		if (this.defaultRoom) this.joinRoomDialog.showModal();
	}

	createOrJoin(event: SubmitEvent) {
		if (!(event.target instanceof HTMLFormElement)) return;

		const data = new FormData(event.target);
		const username = data.get("username");
		if (typeof username !== "string") return;

		const roomId = data.get("room");
		if (typeof roomId === "string")
			socket.emit("joinRoom", roomId.toUpperCase(), username, handleJoin);
		else socket.emit("createRoom", username, handleJoin);

		function handleJoin(jwt: string, room: PublicRoom | JoinError) {
			localStorage.setItem("auth", jwt);
			if (typeof room === "number") return alert(JoinError[room]);

			const url = new URL(location.toString());
			url.searchParams.set("roomId", room.id);
			window.history.replaceState(undefined, "", url.toString());

			const state = useStore();
			state.room = room;
			state.status = "joined";
			state.username = username as string;
		}
	}
}
export default toNative(Home);
</script>
<style scoped>
.manage {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-evenly;
	margin: auto;
	width: 70%;
}

.manage button {
	align-content: space-between;
	justify-content: space-between;
	padding: 10px;
	width: 40%;
	height: 60px;
}

.manage h2 {
	margin: auto;
	width: 100%;
}

dialog {
	justify-content: center;
	align-items: center;
	padding: 1.5em 2.5em;
	width: 500px;
}

dialog[open] {
	display: flex;
}

form > * {
	width: 100%;
	height: 40px;
}
</style>
