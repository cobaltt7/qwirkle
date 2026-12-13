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
	tilesPlaced(tiles: PlacedTile[], deckLength: number): void;
	playersUpdate(players: Players): void;
	gameStart(hand: Tile[], deckLength: number): void;
	gameEnd(reason: EndReason): void;
	chatMessage(message: ChatMessage): void;
}
export interface ClientToServerEvents {
	reconnect(
		jwt: string,
		callback: (
			response: JoinError | (PublicRoom & { deckLength: number; hand: Tile[] }),
		) => void,
	): void;
	exchangeTiles(tiles: number[], callback: (hand: ExchangeError | Tile[]) => void): void;
	placeTiles(tiles: PlacedTile[], callback: (hand: PlaceError | Tile[]) => void): void;
	updateAvatar(seed: string, callback: (response?: StartError) => void): void;
	joinRoom(
		roomId: string,
		username: string,
		callback: (jwt: string, room: JoinError | PublicRoom) => void,
	): void;
	createRoom(
		username: string,
		callback: (jwt: string, room: JoinError | PublicRoom) => void,
	): void;
	startGame(callback: (response?: StartError) => void): void;
	chatMessage(message: string, callback: (response?: PlaceError) => void): void;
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
	qwirkle?: boolean;
}

export type Room = {
	board: Board;
	deck: Tile[];
	host: string;
	players: Players;
	started: boolean;
	id: string;
	hands: Record<string, Tile[]>;
};
export type PublicRoom = Omit<Room, "hands" | "deck"> & { hands?: undefined; deck?: undefined };
export type Rooms = Record<string, Room | undefined>;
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

export type ChatMessage = { author: string; content: string; system?: boolean; qwirkles?: number };

export type JWTClaims = { username: string; roomId: string };
