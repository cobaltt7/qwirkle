import { defineStore } from "pinia";

import { EndReason, FULL_DECK_SIZE, GO_OUT_BONUS } from "../../common/constants.js";
import {
	Board,
	ChatMessage,
	JWTClaims,
	HeldTile,
	PlacedTile,
	PublicRoom,
} from "../../common/types";
import { calculatePoints } from "../../common/util.js";

function getUsername() {
	try {
		const jwt = localStorage.getItem("auth");
		if (!jwt) return null;
		const encoded = jwt.split(".")[1];
		if (!encoded) throw new SyntaxError("Invalid JWT");
		const { username } = JSON.parse(window.atob(encoded)) as JWTClaims;
		if (!username || typeof username !== "string")
			throw new TypeError("Username must be a string");
		return username;
	} catch (error) {
		console.error(error);
		return null;
	}
}

const useStore = defineStore("state", {
	state: () => ({
		username: getUsername(),
		disconnected: false,
		status: null as null | "joined" | "started" | "ended",
		hand: [] as HeldTile[],
		room: null as PublicRoom | null,
		endReason: null as null | EndReason,
		board: {} as Board,
		selectedTile: -1,
		deckLength: FULL_DECK_SIZE,
		lastMove: new Map<number, Set<number>>(),
		chatMessages: [] as ChatMessage[],
	}),
	getters: {
		boardSize(): { rows: [number, number]; columns: [number, number] } {
			return Object.values(this.board)
				.map((row) => Object.values(row))
				.flat()
				.reduce<{ rows: [number, number]; columns: [number, number] }>(
					({ rows: [smallestY, largestY], columns: [smallestX, largestX] }, tile) => ({
						rows: [
							tile.y < smallestY ? tile.y : smallestY,
							tile.y > largestY ? tile.y : largestY,
						],
						columns: [
							tile.x < smallestX ? tile.x : smallestX,
							tile.x > largestX ? tile.x : largestX,
						],
					}),
					{ rows: [0, 0], columns: [0, 0] },
				);
		},
		placedTiles(): PlacedTile[] {
			return Object.values(this.board)
				.map((row) => Object.values(row))
				.flat()
				.filter((tile) => tile.temporary);
		},
		endingGame(): boolean {
			return this.placedTiles.length === this.hand.length && this.deckLength === 0;
		},
		workingScore(): number {
			return calculatePoints(this.placedTiles, this.board) + GO_OUT_BONUS * +this.endingGame;
		},
	},
	actions: {
		resetBoard() {
			for (const index in this.board) {
				if (!this.board.hasOwnProperty(index)) continue;

				const row = this.board[index];
				if (!row) continue;

				const filtered = Object.entries(row)
					.filter(([, tile]) => !tile.temporary)
					.map(([index, tile]) => [index, { ...tile, qwirkle: false }]);
				this.board[index] = Object.fromEntries(filtered);
			}

			this.selectedTile = -1;
			this.hand = this.hand.map((tile) => ({ ...tile, placed: undefined }));
		},
	},
});

export default useStore;
