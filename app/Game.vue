<template>
	<section class="top-bar">
		<PlayersList :scores="true" :players />
		<Chat />
	</section>

	<Board />

	<Hand
		class="hand"
		:selectTile
		:getClasses="
			(index: number, tile: HeldTile) => ({
				selected: index === selectedTile || tile.placed,
				placed: tile.placed,
			})
		"
	>
		<template v-if="workingScore">
			<p class="points">
				<b>{{ workingScore }}</b> points <i v-if="endingGame"><br />Will end game</i>
			</p>
			<button @click="reset" type="button">Reset Hand</button>

			<button v-if="currentTurn" @click="place" type="button">Place Tiles</button>
			<button v-else disabled type="button">Not Your Turn</button>
		</template>
		<button v-else-if="currentTurn" @click="exchange.$el.showModal()" type="button">
			Exchange Tiles
		</button>
	</Hand>

	<div
		class="deck"
		:style="{ '--deck-size': deckPercentage }"
		:title="`${deckLength} tiles left`"
	>
	</div>

	<ExchangeTiles ref="exchange" />
</template>
<script lang="ts">
import { Vue, Component, Ref, toNative, Hook } from "vue-facing-decorator";
import Tile from "./Tile.vue";
import useStore from "./common/store.js";
import { FULL_DECK_SIZE, PlaceError } from "../common/constants.js";
import PlayersList from "./PlayersList.vue";
import socket from "./common/socket.js";
import ExchangeTiles from "./ExchangeTiles.vue";
import Hand from "./Hand.vue";
import { HeldTile } from "../common/types";
import Board from "./Board.vue";
import { getCurrentTurn } from "../common/util.ts";
import Chat from "./Chat.vue";

@Component({ components: { Board, Chat, ExchangeTiles, Hand, PlayersList, Tile } })
class Game extends Vue {
	scale = 1;
	SCALE_BOUNDS = [0.35, 1.5] as const;
	SCALE_INCREMENT = 0.05 as const;

	get endingGame() {
		const state = useStore();
		return state.endingGame;
	}
	get hand() {
		const state = useStore();
		return state.hand;
	}
	get players() {
		const state = useStore();
		return state.room?.players ?? {};
	}
	get selectedTile() {
		const state = useStore();
		return state.selectedTile;
	}
	get workingScore() {
		const state = useStore();
		return state.workingScore;
	}
	get deckLength() {
		const state = useStore();
		return state.deckLength;
	}
	get deckPercentage() {
		return this.deckLength / FULL_DECK_SIZE;
	}
	get currentTurn() {
		const state = useStore();
		return state.room && state.username === getCurrentTurn(state.room.players);
	}

	@Ref readonly exchange!: InstanceType<typeof ExchangeTiles>;

	selectTile(index: number) {
		const state = useStore();
		const tile = this.hand[index];
		if (tile && !tile.placed) state.selectedTile = state.selectedTile === index ? -1 : index;
	}
	place() {
		const state = useStore();
		const tiles = Object.values(state.board)
			.map((row) => Object.values(row))
			.flat()
			.filter((tile) => tile.temporary === true)
			.map((tile) => ({ ...tile, temporary: undefined }));

		socket.emit("placeTiles", tiles, (response) => {
			if (typeof response === "number") alert(PlaceError[response]);
			else state.hand = response;
		});
	}
	reset() {
		const state = useStore();
		state.resetBoard();
	}

	@Hook mounted() {
		window.addEventListener("keydown", this.keybinds);
	}
	@Hook unmounted() {
		window.removeEventListener("keydown", this.keybinds);
	}
	keybinds(event: KeyboardEvent) {
		if (event.repeat) return;
		if (document.querySelector("dialog[open]")) return;
		if (
			event.target instanceof HTMLElement
			&& (event.target.matches("input, textarea, select") || event.target.isContentEditable)
		)
			return;

		if (/^[1-6]$/.test(event.key)) this.selectTile(Number(event.key) - 1);
		else if (event.key === "Escape") this.reset();
		else if (
			event.key === "Enter"
			&& !(event.target instanceof HTMLElement && event.target.matches("button, a[href]"))
		) {
			const count = this.hand.filter((tile) => tile.placed).length;
			const message = `Place ${count} ${count === 1 ? "tile" : "tiles"} for ${
				this.workingScore
			} ${this.workingScore === 1 ? "point" : "points"}?`;
			if (count && confirm(message)) this.place();
		}
	}
}
export default toNative(Game);
</script>
<style scoped>
.top-bar {
	display: flex;
	justify-content: space-between;
}

.hand {
	width: 100%;
	height: 125px;
	overflow-x: auto;
	scrollbar-width: none;
}

.points {
	margin: 0 0 0 8px;
}

.deck {
	background: #61afef;
	width: calc(100% * var(--deck-size));
	height: 10px;
}

:global(main:has(.board)) {
	height: calc(100% - 75px);
}
</style>
