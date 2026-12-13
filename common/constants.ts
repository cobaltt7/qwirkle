export const TILE_COLORS = ["red", "orange", "yellow", "green", "blue", "purple"] as const;
export type TileColor = (typeof TILE_COLORS)[number];
export const TILE_SHAPES = ["circle", "clover", "diamond", "square", "star", "triangle"] as const;
export type TileShape = (typeof TILE_SHAPES)[number];
export const DUPLICATE_TILES = 3;

export const FULL_DECK_SIZE = TILE_COLORS.length * TILE_SHAPES.length * DUPLICATE_TILES;

export const HAND_SIZE = 6;
export const QWIRKLE_LENGTH = 6;
export const QWIRKLE_BONUS = 6;
export const GO_OUT_BONUS = 6;

export enum PlaceError {
	RoomNotFound,
	NotInRoom,
	NotYourTurn,
	LocationAlreadyPlaced,
	TileNotHeld,
	NoSelectedTiles,
	TileNotPlaced,
	NoNeighbors,
	InconsistentRowItems,
	DuplicateRowItems,
	InconsistentColumnItems,
	DuplicateColumnItems,
	NotInLine,
}
export enum JoinError {
	RoomNotFound,
	DuplicateUsername,
	AlreadyStarted,
	NotInRoom,
}
export enum StartError {
	RoomNotFound,
	NotInRoom,
	AlreadyStarted,
	NotHost,
}
export enum ExchangeError {
	RoomNotFound,
	NotInRoom,
	MissingTile,
	NotYourTurn,
	DeckEmpty,
}
export enum EndReason {
	NoTiles,
}

export const ROOM_PARAMETER = "roomId";
