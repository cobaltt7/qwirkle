import type { Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "../../common/types";

import io from "socket.io-client";

import useStore from "./store.js";
import { getCurrentTurn } from "../../common/util.js";

const audio = new Audio("/assets/bell.mp3");

const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io({ autoConnect: false });
socket
	.on("roomsUpdate", (rooms) => {
		const state = useStore();
		state.publicRooms = rooms;
	})
	.on("gameStart", (hand, deckLength) => {
		const state = useStore();
		state.$patch({ hand, status: "started", deckLength });
	})
	.on("playersUpdate", async (players) => {
		const state = useStore();
		if (!state.room) return;

		state.room.players = players;
		if (state.status === "joined" || state.username === getCurrentTurn(players))
			await audio.play();
	})
	.on("tilesPlaced", (tiles, deckLength) => {
		const state = useStore();
		const lastMove = new Map<number, Set<number>>();
		for (const tile of tiles) {
			(state.board[tile.y] ??= {})[tile.x] = tile;
			lastMove.getOrInsert(tile.y, new Set()).add(tile.x);
		}
		state.lastMove = lastMove;
		state.deckLength = deckLength;
	})
	.on("gameEnd", (endReason) => {
		const state = useStore();
		state.$patch({ endReason, status: "ended", deckLength: -1 });
	});
export default socket;
