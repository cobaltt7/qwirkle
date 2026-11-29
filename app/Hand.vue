<template>
	<section class="hand">
		<button
			class="background"
			v-for="[index, tile] in hand.entries()"
			@click="selectTile(index)"
			:class="getClasses(index, tile)"
			:title="`${tile.color} ${tile.shape}`"
			type="button"
		>
			<div
				class="shape"
				:title="`${tile.color} ${tile.shape}`"
				:style="{ background: tile.color, mask: `url('./assets/${tile.shape}.svg')` }"
			>
			</div>
		</button>
		<div>
			<slot></slot>
		</div>
	</section>
</template>
<script lang="ts">
import { Vue, Component, Prop, toNative } from "vue-facing-decorator";
import useStore from "./common/store.js";
import { HeldTile } from "../common/types";

@Component
class Hand extends Vue {
	@Prop({ required: true }) selectTile!: (index: number) => void;
	@Prop({ default: () => ({}) }) getClasses!: (
		index: number,
		tile: HeldTile,
	) => { selected?: boolean; placed?: boolean };

	get hand() {
		const state = useStore();
		return state.hand;
	}
}
export default toNative(Hand);
</script>
<style scoped>
.hand {
	display: flex;
	flex-shrink: 0;
	align-items: center;
}

.background {
	display: inline-block;
	position: relative;
	cursor: var(--cursor);
	margin: 0 5px;
	border: none;
	background-color: #231f20;
	padding: 0;
	width: 100px;
	height: 100px;
}
.shape {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.placed {
	filter: contrast(0.5);
}

.selected {
	cursor: not-allowed;
	margin: 0 15px;
	box-shadow: 0 0 10px 0 #000000;
	width: 80px;
	height: 80px;
}
</style>
