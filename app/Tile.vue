<template>
	<div class="tile" @click="tilePlaced" :class="{ temporary: tile?.temporary, last }">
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
import { getCurrentTurn, tilesInLine } from "../common/util.js";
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
		if (!heldTile) return alert(PlaceError[PlaceError.MissingTile]);
		const board = Object.fromEntries(
			Object.entries(toRaw(state.board)).map(([y, value]) => [
				y,
				Object.fromEntries(
					Object.entries(toRaw(value)).map(([x, value]) => [x, toRaw(value)]),
				),
			]),
		);

		if (board[this.y]?.[this.x]) return alert(PlaceError[PlaceError.AlreadyPlaced]);

		if (!state.room) return alert(PlaceError[PlaceError.NotInRoom]);

		const currentTurn = getCurrentTurn(state.room?.players);
		if (state.username !== currentTurn) return alert(PlaceError[PlaceError.NotYourTurn]);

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
	cursor: pointer;
	aspect-ratio: 1;
	height: calc(100px * var(--scale));
}

.background {
	display: inline-block;
	position: relative;
	z-index: 0;
	cursor: var(--cursor);
	background-color: #231f20;
	width: 100%;
	height: 100%;
}

.temporary .background {
	background-color: #594f52;
}

.last .background {
	z-index: 2;
}

.shape {
	height: 100%;
}

.tile.last::before {
	position: absolute;
	z-index: 1;
	box-shadow: 0 0 0 5px dimgrey;
	/* box-shadow: 0 0 20px 0 black; */
	width: 100%;
	height: 100%;
	content: "";
}
</style>
