<template>
	<section
		class="winners"
		:style="{ 'min-height': `${175 * Math.min(3, orderedPlayers.length) + 150}px` }"
	>
		<div class="winner" v-if="orderedPlayers?.[0]">
			<PlayerCard :scores="true" :player="orderedPlayers[0][1]" />
			<img
				draggable="false"
				alt="🥇"
				src="https://cdn.jsdelivr.net/npm/@discordapp/twemoji@14.0.2/dist/svg/1f947.svg"
			/>
		</div>
		<div class="winner" v-if="orderedPlayers?.[1]">
			<PlayerCard :scores="true" :player="orderedPlayers[1][1]" />
			<img
				draggable="false"
				alt="🥈"
				src="https://cdn.jsdelivr.net/npm/@discordapp/twemoji@14.0.2/dist/svg/1f948.svg"
			/>
		</div>
		<div class="winner" v-if="orderedPlayers?.[2]">
			<PlayerCard :scores="true" :player="orderedPlayers[2][1]" />
			<img
				draggable="false"
				alt="🥉"
				src="https://cdn.jsdelivr.net/npm/@discordapp/twemoji@14.0.2/dist/svg/1f949.svg"
			/>
		</div>
	</section>
	<PlayersList
		class="players"
		:players="Object.fromEntries(orderedPlayers.slice(3))"
		:scores="true"
		:count-from="4"
	/>
	<Board />
</template>
<script lang="ts">
import { Component, Vue, toNative } from "vue-facing-decorator";
import PlayerCard from "./PlayerCard.vue";
import PlayersList from "./PlayersList.vue";
import useStore from "./common/store.js";
import Board from "./Board.vue";

@Component({ components: { Board, PlayerCard, PlayersList } })
class Leaderboard extends Vue {
	get orderedPlayers() {
		const state = useStore();
		return Object.values(state.room?.players || {})
			.sort((one, two) => two.score - one.score)
			.map((player, index) => [player.username, { ...player, index }] as const);
	}
}
export default toNative(Leaderboard);
</script>
<style scoped>
.winners {
	position: relative;
}
.winner {
	position: absolute;
	width: max-content;
}
.winner:first-child {
	left: calc(50% - 105px);
}
.winner:nth-child(2) {
	top: 175px;
	left: calc(30% - 105px);
}
.winner:nth-child(3) {
	top: 350px;
	left: calc(70% - 105px);
}
.winner > img {
	margin: 0 15px;
	width: 180px;
	user-select: none;
}
.players {
	justify-content: center;
	margin: 0 auto;
	width: 100%;
}
</style>
