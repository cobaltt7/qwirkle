<template>
	<PlayersList :scores="true" :players />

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
			<button @click="place" type="button">Place Tiles</button>
		</template>
		<template v-else>
			<button @click="exchange.$el.showModal()" type="button">Exchange Tiles</button>
		</template>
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
import { Vue, Component, Ref, toNative } from "vue-facing-decorator";
import PlayersList from "./PlayersList.vue";
import Tile from "./Tile.vue";
import { dragscroll } from "vue-dragscroll";
import useStore from "./common/store.js";
import { FULL_DECK_SIZE, PlaceError } from "../common/constants.js";
import socket from "./common/socket.js";
import ExchangeTiles from "./ExchangeTiles.vue";
import Hand from "./Hand.vue";
import { HeldTile } from "../common/types";
import Board from "./Board.vue";

@Component({
	directives: { dragscroll },
	components: { Board, PlayersList, Tile, ExchangeTiles, Hand },
})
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

	@Ref readonly exchange!: InstanceType<typeof ExchangeTiles>;

	selectTile(index: number) {
		const state = useStore();
		const tile = this.hand[index];
		if (tile && !tile?.placed) state.selectedTile = index;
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

			this.reset();
		});
	}
	reset() {
		const state = useStore();
		for (const index in state.board) {
			if (!state.board.hasOwnProperty(index)) continue;

			const row = state.board[index];
			if (!row) continue;

			const filtered = Object.entries(row).filter(([, tile]) => !tile.temporary);
			state.board[index] = Object.fromEntries(filtered);
		}

		state.selectedTile = -1;
		state.hand = this.hand.map((tile) => ({ ...tile, placed: undefined }));
	}
}
export default toNative(Game);
</script>
<style scoped>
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
</style>
