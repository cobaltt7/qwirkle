<template>
	<section class="board" :style="{ '--scale': scale }">
		<div class="rows" v-dragscroll>
			<div class="row" v-for="rowIndex in boardSize.rows[1] - boardSize.rows[0] + 3">
				<Tile
					v-for="columnIndex in boardSize.columns[1] - boardSize.columns[0] + 3"
					:rowIndex
					:columnIndex
					:scale
				/>
			</div>
		</div>
		<div class="zoom">
			<button :disabled="scale === SCALE_BOUNDS[1]" @click="zoomIn">
				<span>+</span>
			</button>
			<button :disabled="scale === SCALE_BOUNDS[0]" @click="zoomOut">
				<span>-</span>
			</button>
		</div>
	</section>
</template>
<script lang="ts">
import { Vue, Component, toNative } from "vue-facing-decorator";
import Tile from "./Tile.vue";
import { dragscroll } from "vue-dragscroll";
import useStore from "./common/store.js";

@Component({ components: { Tile }, directives: { dragscroll } })
class Board extends Vue {
	scale = 1;
	SCALE_BOUNDS = [0.35, 1.5] as const;
	SCALE_INCREMENT = 0.05 as const;

	get boardSize() {
		const state = useStore();
		return state.boardSize;
	}
	get hand() {
		const state = useStore();
		return state.hand;
	}

	zoomIn() {
		this.scale = Math.min(this.SCALE_BOUNDS[1], this.scale + this.SCALE_INCREMENT);
	}
	zoomOut() {
		this.scale = Math.max(this.SCALE_BOUNDS[0], this.scale - this.SCALE_INCREMENT);
	}
}
export default toNative(Board);
</script>
<style scoped>
.board {
	display: flex;
	position: relative;
	justify-content: flex-start;
	align-items: flex-start;
	border: 1px solid #000;
	height: 100%;
	min-height: 0;
}

.board::-webkit-scrollbar {
	display: none;
}

.rows {
	margin: auto;
	max-height: 100%;
	overflow: auto;
	scrollbar-width: none;
	--cursor: grab;
	cursor: var(--cursor);
}

.row {
	display: flex;
}

.zoom {
	position: absolute;
	right: 0;
	bottom: 0;
	user-select: none;
}

.zoom button {
	align-content: center;
	justify-content: center;
	margin: 10px;
	border-radius: 100%;
	width: 50px;
	height: 50px;
	font-size: 40px;
}

.zoom button span {
	height: 10.5px;
	line-height: 0;
}

:global(main:has(.board)) {
	height: calc(100% - 75px);
}
</style>
