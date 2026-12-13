import type { Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "../../common/types";

import io from "socket.io-client";

import useStore from "./store.js";
import { getCurrentTurn, getNeighborhood } from "../../common/util.js";
import { JoinError, QWIRKLE_LENGTH } from "../../common/constants.js";

const chime = new Audio("/assets/chime.mp3");
const beep = new Audio("/assets/beep.mp3");

const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io({ autoConnect: false });
socket
	.on("gameStart", (hand, deckLength) => {
		const state = useStore();
		state.$patch({ hand, status: "started", deckLength });
	})
	.on("playersUpdate", async (players) => {
		const state = useStore();
		if (!state.room) return;

		const oldPlayers = Object.keys(state.room.players).length;
		const newPlayers = Object.keys(players).length;

		if (
			oldPlayers > newPlayers
			|| (state.status === "started"
				&& getCurrentTurn(players) == state.username
				&& getCurrentTurn(state.room.players) != state.username)
		)
			await chime.play();
		else if (newPlayers < oldPlayers) await beep.play();

		state.room.players = players;
	})
	.on("chatMessage", (message) => {
		const state = useStore();
		state.chatMessages.push(message);
	})
	.on("tilesPlaced", (tiles, deckLength) => {
		const state = useStore();
		state.resetBoard();
		state.deckLength = deckLength;

		const lastMove = new Map<number, Set<number>>();
		for (const tile of tiles) {
			(state.board[tile.y] ??= {})[tile.x] = tile;
			lastMove.getOrInsert(tile.y, new Set()).add(tile.x);
		}
		state.lastMove = lastMove;

		const qwirkles = getNeighborhood(tiles, state.board)
			.filter((line) => line.length === QWIRKLE_LENGTH)
			.flat();
		for (const tile of qwirkles) {
			if (state.board[tile.y] && state.board[tile.y]![tile.x])
				state.board[tile.y]![tile.x] = { ...state.board[tile.y]![tile.x]!, qwirkle: true };
		}
	})
	.on("gameEnd", (endReason) => {
		const state = useStore();
		state.$patch({ endReason, status: "ended", deckLength: -1 });
	})
	.on("disconnect", () => {
		const state = useStore();
		state.disconnected = true;
	})
	.on("connect", () => {
		const jwt = localStorage.getItem("auth");
		if (!jwt) return;
		socket.emit("reconnect", jwt, (room) => {
			if (typeof room === "number") return alert(JoinError[room]);
			const state = useStore();
			state.disconnected = false;
			state.status = room.started ? "started" : "joined";
			state.room = room;
			state.hand = room.hand;
			state.board = room.board;
			state.deckLength = room.deckLength;
			state.lastMove = new Map();
		});
	});
export default socket;
