<template>
	<div
		class="tile"
		@click="tilePlaced"
		:class="{ temporary: tile?.temporary, last, qwirkle: tile?.qwirkle }"
	>
		<div class="background" v-if="tile">
			<div
				class="shape"
				:title="`${tile.color} ${tile.shape}`"
				:style="{ background: tile.color, mask: `url('./assets/${tile.shape}.svg')` }"
			>
			</div>
		</div>
	</div>
</template>
<script lang="ts">
import { Prop, Vue, Component, toNative } from "vue-facing-decorator";
import { tilesInLine } from "../common/util.js";
import type { PlacedTile } from "../common/types.js";
import { verifyTile } from "../common/util.js";
import { PlaceError } from "../common/constants.js";
import useStore from "./common/store.js";
import { toRaw } from "vue";

@Component
class Tile extends Vue {
	@Prop({ required: true }) columnIndex!: number;
	@Prop({ required: true }) rowIndex!: number;
	@Prop({ default: 1 }) scale!: number;

	get y() {
		const state = useStore();
		return state.boardSize.rows[0] + this.rowIndex - 2;
	}
	get x() {
		const state = useStore();
		return state.boardSize.columns[0] + this.columnIndex - 2;
	}
	get tile() {
		const state = useStore();
		return state.board[this.y]?.[this.x] ?? null;
	}
	get last(): boolean {
		const state = useStore();
		return state.lastMove.get(this.y)?.has(this.x) ?? false;
	}

	tilePlaced() {
		const state = useStore();
		const heldTile = state.hand[state.selectedTile];
		if (!heldTile) return alert(PlaceError[PlaceError.TileNotHeld]);
		const board = Object.fromEntries(
			Object.entries(toRaw(state.board)).map(([y, value]) => [
				y,
				Object.fromEntries(
					Object.entries(toRaw(value)).map(([x, value]) => [x, toRaw(value)]),
				),
			]),
		);

		if (board[this.y]?.[this.x]) return alert(PlaceError[PlaceError.LocationAlreadyPlaced]);

		if (!state.room) return alert(PlaceError[PlaceError.NotInRoom]);

		const tile: PlacedTile = { ...heldTile, x: this.x, y: this.y, temporary: true };
		(board[tile.y] ??= {})[tile.x] = { ...tile };

		const error = verifyTile(tile, board);
		if (error) return alert(PlaceError[error]);

		if (!tilesInLine([...state.placedTiles, tile], board))
			return alert(PlaceError[PlaceError.NotInLine]);

		if (
			Object.values(board).map(Object.values).flat().length === 1
			&& (tile.y !== 0 || tile.x !== 0)
		) {
			tile.x = 0;
			tile.y = 0;
		}

		heldTile.placed = true;
		(state.board[tile.y] ??= {})[tile.x] = tile;
		state.selectedTile = -1;
	}
}
export default toNative(Tile);
</script>
<style scoped>
.tile {
	display: inline-block;
	position: relative;
	aspect-ratio: 1;
	height: calc(100px * var(--scale));
}

.tile:not(:has(> .background)) {
	cursor: pointer;
}

.background {
	display: inline-block;
	position: relative;
	z-index: 0;
	background-color: #231f20;
	width: 100%;
	height: 100%;
}

.shape {
	height: 100%;
}

.qwirkle {
	animation: 2s qwirkle;
}

.temporary .background {
	background-color: #594f52;
}

.qwirkle .background {
	z-index: 2;
}

.last .background {
	z-index: 4;
}

.qwirkle::before {
	position: absolute;
	z-index: 1;
	box-shadow: 0 0 calc(20px * var(--scale)) calc(15px * var(--scale)) yellow;
	width: 100%;
	height: 100%;
	content: "";
}

.last::after {
	position: absolute;
	top: calc(-5px * var(--scale));
	left: calc(-5px * var(--scale));
	z-index: 3;
	background: dimgrey;
	width: calc(100% + (10px * var(--scale)));
	height: calc(100% + (10px * var(--scale)));
	content: "";
}

@keyframes qwirkle {
	0%,
	100% {
	}

	20%,
	60% {
		rotate: 10deg;
		scale: 1.1;
	}

	40%,
	80% {
		rotate: -10deg;
		scale: 1.1;
	}
}
</style>
