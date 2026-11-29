<template>
	<section class="players">
		<PlayerCard
			v-for="(player, index) in Object.values(players).sort(
				(one, two) => one.index - two.index,
			)"
			:scores
			:player="player"
			:active="player.username === username"
			:data-index="typeof countFrom === 'number' ? '#' + (countFrom + index) : undefined"
		/>
	</section>
</template>
<script lang="ts">
import { Component, Vue, Prop, toNative } from "vue-facing-decorator";
import type { Players } from "../common/types.js";
import PlayerCard from "./PlayerCard.vue";
import useStore from "./common/store.js";

@Component({ components: { PlayerCard } })
class PlayersList extends Vue {
	@Prop({ default: false }) scores!: boolean;
	@Prop({ required: true }) players!: Players;
	@Prop countFrom?: number;

	get username() {
		const state = useStore();
		return state.username;
	}
}
export default toNative(PlayersList);
</script>
<style scoped>
.players {
	display: flex;
	flex-shrink: 0;
	align-items: center;
	margin-bottom: 20px;
	padding-bottom: 10px;
	height: 150px;
	overflow: auto;
}
[data-index]::before {
	position: absolute;
	top: 0.5em;
	right: 0.5em;
	z-index: 2;
	content: attr(data-index);
}
[data-index] {
	position: relative;
	z-index: 1;
}
</style>
