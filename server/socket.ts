import type { Server as HTTPServer } from "node:http";
import type {
	ClientToServerEvents,
	InterServerEvents,
	Room,
	Rooms,
	ServerToClientEvents,
	SocketData,
	Tile,
	JWTClaims,
} from "../common/types.js";
import { jwtVerify, SignJWT } from "jose-node-esm-runtime";
import { Server as SocketServer } from "socket.io";

import {
	EndReason,
	ExchangeError,
	GO_OUT_BONUS,
	JoinError,
	PlaceError,
	QWIRKLE_LENGTH,
	StartError,
} from "../common/constants.js";
import {
	calculateNeighborhoodPoints,
	countTiles,
	generateDeck,
	generateHand,
	getCurrentTurn,
	getNeighborhood,
	getRandomTile,
	sortHand,
	tilesInLine,
	verifyTile,
} from "../common/util.js";

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

const fullDeck = generateDeck();
const rooms: Rooms = {};

export default function connectIo(server: HTTPServer) {
	const io = new SocketServer<
		ClientToServerEvents,
		ServerToClientEvents,
		InterServerEvents,
		SocketData
	>(server);

	io.on("connection", (socket) => {
		const roomId = [...socket.rooms.values()][1];
		if (roomId) {
			const room = rooms[roomId];
			if (room) socket.emit("playersUpdate", room.players);
		}
		socket
			.on("createRoom", async (username, callback) => {
				socket.data.username = username;

				const roomId = generateRoomId();
				if (rooms[roomId])
					throw new ReferenceError(`Created duplicate room ${rooms[roomId]}`);
				const deck = Array.from(fullDeck);
				const room: Room = {
					deck,
					board: {},
					host: username,
					players: {},
					started: false,
					id: roomId,
					hands: {},
				};

				room.players[username] = { index: 0, score: 0, username };
				rooms[roomId] = room;

				const jwt = await new SignJWT({ username, roomId } satisfies JWTClaims)
					.setProtectedHeader({ alg: "HS256" })
					.setIssuedAt()
					.sign(secret);

				socket.join(roomId);
				callback(jwt, {
					board: {},
					host: username,
					players: room.players,
					started: false,
					id: roomId,
				});
				io.to(roomId).emit("playersUpdate", room.players);
			})
			.on("joinRoom", async (roomId, username, callback) => {
				const jwt = await new SignJWT({ username, roomId } satisfies JWTClaims)
					.setProtectedHeader({ alg: "HS256" })
					.setIssuedAt()
					.sign(secret);
				socket.data.username = username;

				const room = rooms[roomId];
				if (!room) return callback(jwt, JoinError.RoomNotFound);

				if (room?.players[username]) return callback(jwt, JoinError.DuplicateUsername);
				room.players[username] = { index: 0, score: 0, username };

				if (room.started) return callback(jwt, JoinError.AlreadyStarted);

				socket.join(roomId);
				callback(jwt, {
					board: {},
					host: room.host,
					players: room.players,
					started: false,
					id: roomId,
				});
				io.to(roomId).emit("playersUpdate", room.players);
			})
			.on("updateAvatar", (seed, callback) => {
				const roomId = [...socket.rooms.values()][1];
				if (!roomId) return callback(StartError.NotInRoom);

				const room = rooms[roomId];
				if (!room) return callback(StartError.RoomNotFound);

				if (room.started) return callback(StartError.AlreadyStarted);

				const player = room.players[socket.data.username];
				if (!player) return callback(StartError.NotHost);

				player.seed = seed;
				room.players[socket.data.username] = player;
				io.to(roomId).emit("playersUpdate", room.players);
				callback();
			})
			.on("startGame", async (callback) => {
				const roomId = [...socket.rooms.values()][1];
				if (!roomId) return callback(StartError.NotInRoom);
				const room = rooms[roomId];
				if (!room) return callback(StartError.RoomNotFound);
				if (room.started) return callback(StartError.AlreadyStarted);
				if (room.host !== socket.data.username) return callback(StartError.NotHost);

				room.started = true;

				const allPlayers = await io.in(roomId).fetchSockets();
				for (const player of allPlayers) {
					player.emit(
						"gameStart",
						(room.hands[player.data.username] = generateHand(room.deck)),
						room.deck.length,
					);
				}

				const sortedPlayers = Object.keys(room.players)
					.map((username) => [username, countTiles(room.hands[username] ?? [])] as const)
					.sort(([, one], [, two]) => two - one);
				for (const [index, [username]] of sortedPlayers.entries()) {
					const player = room.players[username];
					if (!player) continue;
					player.index = index;
					room.players[username] = player;
				}

				io.to(roomId).emit("playersUpdate", room.players);
				callback();
			})
			.on("chatMessage", (message, callback) => {
				const roomId = [...socket.rooms.values()][1];
				if (!roomId || !socket.data.username) return callback(PlaceError.NotInRoom);

				io.to(roomId).emit("chatMessage", {
					author: socket.data.username,
					content: message,
				});
				callback();
			})
			.on("placeTiles", (tiles, callback) => {
				if (!tiles.length) return callback(PlaceError.NoSelectedTiles);

				const roomId = [...socket.rooms.values()][1];
				if (!roomId || !socket.data.username) return callback(PlaceError.NotInRoom);
				const room = rooms[roomId];
				if (!room) return callback(PlaceError.RoomNotFound);

				const currentTurn = getCurrentTurn(room.players);
				if (socket.data.username !== currentTurn) return callback(PlaceError.NotYourTurn);

				const hand = [...(room.hands[socket.data.username] ?? [])];

				const board = structuredClone(room.board);
				const deck = structuredClone(room.deck);
				for (const tile of tiles) {
					if (board[tile.y]?.[tile.x]) return callback(PlaceError.LocationAlreadyPlaced);
					(board[tile.y] ??= {})[tile.x] = tile;

					const index = hand.findIndex(
						(heldTile) =>
							heldTile.color === tile.color && heldTile.shape === tile.shape,
					);
					if (index === -1) return callback(PlaceError.TileNotHeld);

					const newTile = getRandomTile(deck);
					if (newTile) hand[index] = newTile;
					else hand.splice(index, 1);
				}

				for (const tile of tiles) {
					const error = verifyTile(tile, board);
					if (error) return callback(error);
				}

				if (!tilesInLine(tiles, board)) return callback(PlaceError.NotInLine);

				room.board = board;
				room.deck = deck;
				const player = room.players[socket.data.username];
				const neighborhood = getNeighborhood(tiles, board);
				const points =
					calculateNeighborhoodPoints(neighborhood) + GO_OUT_BONUS * +!hand.length;
				room.players[socket.data.username] = {
					index: (player?.index ?? 0) + Object.keys(room.players).length,
					score: (player?.score ?? 0) + points,
					tiles: hand.length,
					username: socket.data.username,
					seed: player?.seed,
				};
				io.to(roomId).emit("tilesPlaced", tiles, room.deck.length);
				io.to(roomId).emit("playersUpdate", room.players);
				io.to(roomId).emit("chatMessage", {
					author: socket.data.username,
					system: true,
					content: points + (points === 1 ? " point" : " points"),
					qwirkles: neighborhood.filter((line) => line.length === QWIRKLE_LENGTH).length,
				});
				callback((room.hands[socket.data.username] = sortHand(hand)));
				if (!hand.length) {
					io.to(roomId).emit("gameEnd", EndReason.NoTiles);
					rooms[roomId] = undefined;
				}
			})
			.on("exchangeTiles", (indexes, callback) => {
				const roomId = [...socket.rooms.values()][1];
				if (!roomId || !socket.data.username) return callback(ExchangeError.NotInRoom);
				const room = rooms[roomId];
				if (!room) return callback(ExchangeError.RoomNotFound);

				const currentTurn = getCurrentTurn(room.players);
				if (socket.data.username !== currentTurn)
					return callback(ExchangeError.NotYourTurn);

				const hand = [...(room.hands[socket.data.username] ?? [])];
				const deck = structuredClone(room.deck);

				const tiles = indexes
					.map((index) => hand[index])
					.filter((tile): tile is Tile => !!tile);
				if (tiles.length !== indexes.length) return callback(ExchangeError.MissingTile);

				for (const index of indexes) {
					const newTile = getRandomTile(deck);
					if (!newTile) return callback(ExchangeError.DeckEmpty);

					hand[index] = newTile;
				}

				deck.push(...tiles);
				room.deck = deck;

				const player = room.players[socket.data.username];
				room.players[socket.data.username] = {
					index: (player?.index ?? 0) + Object.keys(room.players).length,
					score: player?.score ?? 0,
					tiles: hand.length,
					username: socket.data.username,
					seed: player?.seed,
				};
				io.to(roomId).emit("playersUpdate", room.players);
				io.to(roomId).emit("chatMessage", {
					author: socket.data.username,
					system: true,
					content: `Exchanged ${indexes.length} ${
						indexes.length === 1 ? "tile" : "tiles"
					}`,
				});
				callback((room.hands[socket.data.username] = sortHand(hand)));
			})
			.on("disconnecting", () => {
				const roomId = [...socket.rooms.values()][1];
				if (!roomId) return;

				const room = rooms[roomId];
				if (!room) return;

				if (room.started) {
					const player = room.players[socket.data.username];
					if (!player) return;
					player.disconnected = true;
					room.players[socket.data.username] = player;
				} else {
					delete room.players[socket.data.username];
				}

				io.to(roomId).emit("playersUpdate", room.players);
			})
			.on("reconnect", async (jwt, callback) => {
				const { username, roomId } = (await jwtVerify(jwt, secret)).payload as JWTClaims;
				if (!username || typeof username !== "string")
					throw new TypeError("Username must be a string");
				socket.data.username = username;

				const room = rooms[roomId];
				if (!room) return callback(JoinError.RoomNotFound);

				if (!room?.players[username]) return callback(JoinError.NotInRoom);
				room.players[username].disconnected = false;

				socket.join(roomId);
				callback({
					...room,
					deck: undefined,
					hands: undefined,
					deckLength: room.deck.length,
					hand: (room.hands[socket.data.username] ??= generateHand(room.deck)),
				});
				io.to(roomId).emit("playersUpdate", room.players);
			});
	});
}

function generateRoomId(): string {
	const alphabet = "23456789".repeat(2) + "ACEFGHJKLPQRTXYZ";
	const id = Array.from(
		{ length: 6 },
		() => alphabet[Math.floor(Math.random() * alphabet.length)],
	).join("");
	return rooms[id] ? generateRoomId() : id;
}
