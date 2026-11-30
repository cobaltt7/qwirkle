import type {
	EndReason,
	ExchangeError,
	JoinError,
	PlaceError,
	StartError,
	TileColor,
	TileShape,
} from "./constants.js";

import { JWTClaims } from "./util.js";

export interface ServerToClientEvents {
	tilesPlaced: (tiles: PlacedTile[], deckLength: number) => void;
	playersUpdate: (players: Players) => void;
	gameStart: (hand: Tile[], deckLength: number) => void;
	gameEnd: (reason: EndReason) => void;
}
export interface ClientToServerEvents {
	reconnect(
		jwt: string,
		callback: (response: JoinError | (Room & { deckLength: number; hand: Tile[] })) => void,
	): void;	
	exchangeTiles: (tiles: number[], callback: (hand: ExchangeError | Tile[]) => void) => void;
	placeTiles: (tiles: PlacedTile[], callback: (hand: PlaceError | Tile[]) => void) => void;
	updateAvatar: (seed: string, callback: (response?: StartError) => void) => void;
	joinRoom: (
		roomId: string,
		username: string,
		callback: (jwt: string, room: JoinError | Room) => void,
	) => void;
	createRoom: (username: string, callback: (jwt: string, room: JoinError | Room) => void) => void;
	mounted: () => void;
	startGame: (callback: (response: StartError) => void) => void;
}
export interface InterServerEvents {}
export interface SocketData {
	username: string;
}

export interface Location {
	x: number;
	y: number;
}
export interface Tile {
	color: TileColor;
	shape: TileShape;
}
export interface HeldTile extends Tile {
	placed?: boolean;
}
export interface PlacedTile extends Tile, Location {
	temporary?: boolean;
}

export type Room = {
	board: Board;
	deck: Tile[];
	host: string;
	players: Players;
	started: boolean;
	id: string;
};
export type Rooms = Record<string, Room>;
export type Board = { [y: number]: { [x: number]: PlacedTile } };
export type Player = {
	index: number;
	score: number;
	username: string;
	seed?: string;
	tiles?: number;
	disconnected?: boolean;
};
export type Players = Record<string, Player>;
