<template>
	<dialog>
		<form method="dialog">
			<Hand
				class="hand"
				:selectTile
				:getClasses="(index: number) => ({ selected: selectedTiles.has(index) })"
			/>
			<button @click="reset()">Cancel</button>
			<button @click="submit">Exchange Tiles</button>
		</form>
	</dialog>
</template>
<script lang="ts">
import { Component, Vue, toNative } from "vue-facing-decorator";
import socket from "./common/socket.js";
import useStore from "./common/store.js";
import Hand from "./Hand.vue";
import { ExchangeError } from "../common/constants.js";

@Component({ components: { Hand } })
class ExchangeTiles extends Vue {
	selectedTiles = new Set<number>();

	selectTile(index: number) {
		this.selectedTiles[this.selectedTiles.has(index) ? "delete" : "add"](index);
	}
	submit() {
		socket.emit("exchangeTiles", Array.from(this.selectedTiles), (response) => {
			const state = useStore();

			if (typeof response === "number") alert(ExchangeError[response]);
			else state.hand = response;
		});
		this.reset();
	}
	reset() {
		this.$el.close();
		this.selectedTiles.clear();
	}
}
export default toNative(ExchangeTiles);
</script>
<style scoped>
dialog {
	justify-content: center;
	align-items: center;
	min-width: 500px;
}

dialog[open] {
	display: flex;
}

form {
	width: 100%;
	height: 100%;
}

form > :not(.hand) {
	display: flex;
	flex-wrap: wrap;
	align-content: center;
	justify-content: center;
	width: 100%;
	height: 40px;
}

.hand {
	margin: 20px;
	height: 80px;
}
</style>
