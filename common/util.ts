import type { Board, Location, PlacedTile, Players, Tile } from "./types.js";

import {
	DUPLICATE_TILES,
	HAND_SIZE,
	PlaceError,
	QWIRKLE_BONUS,
	QWIRKLE_LENGTH,
	TILE_COLORS,
	TILE_SHAPES,
	TileColor,
	TileShape,
} from "./constants.js";

export function verifyTile(location: Location, board: Board): PlaceError | undefined {
	const tile = board[location.y]?.[location.x];
	if (!tile) return PlaceError.TileNotPlaced;

	const { row, column } = getNeighbors(tile, board);
	if (
		row.length < 2
		&& column.length < 2
		&& Object.values(board).flatMap(Object.values).length !== 1
	)
		return PlaceError.NoNeighbors;

	const rowResult = verifyLine(row);
	if (rowResult) return PlaceError[`${rowResult}RowItems`];
	const columnResult = verifyLine(column);
	if (columnResult) return PlaceError[`${columnResult}ColumnItems`];
}
function verifyLine(line: PlacedTile[]) {
	const isSameColor = line.every((tile) => tile.color === line[0]?.color);
	const isSameShape = line.every((tile) => tile.shape === line[0]?.shape);
	if (!(isSameColor || isSameShape)) return "Inconsistent";

	const key = isSameColor ? "shape" : "color";
	return new Set(line.map((tile) => tile[key])).size < line.length && "Duplicate";
}

export function tilesInLine(tiles: Location[], board: Board) {
	if (!tiles[0]) return true;
	const neighbors = getNeighbors(tiles[0], board);

	const firstRow = neighbors.row[0];
	const firstColumn = neighbors.column[0];
	if (!firstRow || !firstColumn) return false;
	const lastRow = neighbors.row.at(-1) ?? firstRow;
	const lastColumn = neighbors.column.at(-1) ?? firstColumn;

	return (
		tiles.every((tile) => tile.y === firstRow.y && tile.x >= firstRow.x && tile.x <= lastRow.x)
		|| tiles.every(
			(tile) => tile.x === firstColumn.x && tile.y >= firstColumn.y && tile.y <= lastColumn.y,
		)
	);
}

export function calculatePoints(tiles: Location[], board: Board) {
	return calculateNeighborhoodPoints(getNeighborhood(tiles, board));
}

export function calculateNeighborhoodPoints(neighborhood: PlacedTile[][]) {
	const score = neighborhood.reduce(
		(acc, { length }) => acc + length + (length === QWIRKLE_LENGTH ? QWIRKLE_BONUS : 0),
		0,
	);
	return score;
}

export function getNeighborhood(tiles: Location[], board: Board) {
	const rows = new Map<PlacedTile, PlacedTile[]>();
	const columns = new Map<PlacedTile, PlacedTile[]>();

	for (const tile of tiles) {
		const { row, column } = getNeighbors(tile, board);
		if (row[1]) rows.set(row[1], row);
		if (column[1]) columns.set(column[1], column);
	}

	const lines = [...rows.values(), ...columns.values()];
	return lines.length ? lines : tiles.map((tile) => [board[tile.y]![tile.x]!]);
}
function getNeighbors(location: Location, board: Board) {
	const tile = board[location.y]?.[location.x];
	let left = tile,
		right = tile,
		top = tile,
		bottom = tile;
	if (!tile) throw new ReferenceError("No tile at specified location");

	const neighbors = { row: [tile], column: [tile] };

	while (left && (left = board[location.y]?.[left.x - 1])) neighbors.row.unshift(left);
	while (right && (right = board[location.y]?.[right.x + 1])) neighbors.row.push(right);

	while (top && (top = board[top.y - 1]?.[location.x])) neighbors.column.unshift(top);
	while (bottom && (bottom = board[bottom.y + 1]?.[location.x])) neighbors.column.push(bottom);

	return neighbors;
}

export function countTiles(tiles: Tile[]) {
	const counts: Partial<Record<TileColor | TileShape, number>> = {};
	const seen = new Set<string>();
	let largestFound = 0;

	for (const { color, shape } of tiles) {
		if (seen.has(`${color},${shape}`)) continue;
		seen.add(`${color},${shape}`);

		counts[color] = (counts[color] ?? 0) + 1;
		counts[shape] = (counts[shape] ?? 0) + 1;
		largestFound = Math.max(largestFound, counts[color] ?? 0, counts[shape] ?? 0);
	}

	return largestFound + (largestFound === QWIRKLE_LENGTH ? QWIRKLE_BONUS : 0);
}

export function sortHand(hand: Tile[]) {
	return hand.sort(
		(one, two) =>
			TILE_COLORS.indexOf(one.color) - TILE_COLORS.indexOf(two.color)
			|| TILE_SHAPES.indexOf(one.shape) - TILE_SHAPES.indexOf(two.shape),
	);
}

export function getRandomTile(deck: Tile[], required: true): Tile;
export function getRandomTile(deck: Tile[], required?: false): Tile | undefined;
export function getRandomTile(deck: Tile[], required = false): Tile | undefined {
	const index = Math.floor(Math.random() * deck.length);
	const tile = deck[index];
	if (!tile && required) throw new RangeError("Deck is empty");
	deck.splice(index, 1);
	return tile;
}

export function generateHand(deck: Tile[], hand: Tile[] = []) {
	while (deck.length && hand.length < HAND_SIZE) hand.push(getRandomTile(deck, true));
	return sortHand(hand);
}

export function generateDeck() {
	return TILE_COLORS.map((color) => {
		return TILE_SHAPES.map((shape) => {
			return Array<Tile>(DUPLICATE_TILES).fill({ color, shape });
		});
	}).flat(2);
}

export function getCurrentTurn(players: Players) {
	return Object.entries(players).reduce((acc, [username, player]) =>
		player.index < acc[1].index ? [username, player] : acc,
	)[0];
}
