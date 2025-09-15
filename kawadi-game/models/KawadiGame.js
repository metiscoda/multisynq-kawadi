// Main Kawadi Game Model
// Manages the overall game state, rules, and player interactions

class KawadiGame extends Multisynq.Model {
    init() {
        this.gameState = GAME_STATE.INITIALIZED;
        this.currentPlayerColor = TEAM_COLOR.RED;
        this.currentRemainingThrows = 0;
        this.currentThrows = [];
        this.selectedThrowIndex = -1;
        this.gameStarted = false;
        this.players = new Map();
        this.tiles = new Map();
        this.shells = [];
        this.piecesWithMoves = [];
        this.tilesChangedDuringCommand = [];

        this.beWellKnownAs("gameRoot");

        // Create lobby relay for reporting to lobby session
        LobbyRelayModel.create();

        // Initialize board
        this.initializeBoard();
        
        // Create shells
        for (let i = 0; i < Q.NUM_SHELLS; i++) {
            const shell = KawadiShell.create();
            this.shells.push(shell);
        }

        // Subscribe to player events
        this.subscribe(this.sessionId, "view-join", this.playerJoined);
        this.subscribe(this.sessionId, "view-exit", this.playerLeft);
        this.subscribe("game", "throwShells", this.throwShells);
        this.subscribe("game", "movePiece", this.movePiece);
        this.subscribe("game", "selectThrow", this.selectThrow);
        this.subscribe("game", "startGame", this.startGame);
    }

    initializeBoard() {
        // Create the central goal
        const goal = KawadiTile.create({
            tileId: 0,
            tileType: TILE_TYPE.GOAL,
            x: Q.BOARD_SIZE / 2,
            y: Q.BOARD_SIZE / 2,
            radius: Q.TILE_SIZE
        });
        this.tiles.set(0, goal);

        // Create a proper Kawadi board structure
        // Based on the server-side reference implementation
        this.createKawadiBoard();
    }

    createKawadiBoard() {
        let tileId = 1;
        
        // Create team homes and their associated tiles
        const teamHomes = new Map();
        const teamColors = [TEAM_COLOR.RED, TEAM_COLOR.GREEN, TEAM_COLOR.BLUE, TEAM_COLOR.YELLOW];
        
        // Create team homes first
        for (let i = 0; i < 4; i++) {
            const color = teamColors[i];
            const home = KawadiTile.create({
                tileId: tileId++,
                tileType: TILE_TYPE.HOME,
                x: this.getTeamHomePosition(i).x,
                y: this.getTeamHomePosition(i).y,
                radius: Q.TILE_SIZE
            });
            this.tiles.set(home.tileId, home);
            teamHomes.set(color, home);
        }

        // Create outer perimeter (anti-clockwise)
        const outerTiles = this.createOuterPerimeter(tileId);
        tileId = outerTiles.tileId;

        // Create inner perimeter (clockwise) 
        const innerTiles = this.createInnerPerimeter(tileId);
        tileId = innerTiles.tileId;

        // Connect team homes to outer perimeter
        this.connectTeamHomesToBoard(teamHomes, outerTiles.tiles);

        // Store team home references
        this.teamHomes = teamHomes;
    }

    getTeamHomePosition(teamIndex) {
        const positions = [
            { x: 80, y: 80 },    // Red - top left
            { x: 400, y: 80 },   // Green - top right
            { x: 400, y: 400 },  // Blue - bottom right
            { x: 80, y: 400 }    // Yellow - bottom left
        ];
        return positions[teamIndex];
    }

    createOuterPerimeter(startTileId) {
        let tileId = startTileId;
        const tiles = [];
        
        // Create outer perimeter tiles (16 tiles total)
        const positions = [
            // Red section (top)
            { x: 120, y: 80 }, { x: 160, y: 80 }, { x: 200, y: 80 }, { x: 240, y: 80 },
            // Green section (right)
            { x: 400, y: 120 }, { x: 400, y: 160 }, { x: 400, y: 200 }, { x: 400, y: 240 },
            // Blue section (bottom)
            { x: 360, y: 400 }, { x: 320, y: 400 }, { x: 280, y: 400 }, { x: 240, y: 400 },
            // Yellow section (left)
            { x: 80, y: 360 }, { x: 80, y: 320 }, { x: 80, y: 280 }, { x: 80, y: 240 }
        ];

        for (let i = 0; i < positions.length; i++) {
            const pos = positions[i];
            const tileType = (i % 4 === 0) ? TILE_TYPE.SAFE : TILE_TYPE.REGULAR;
            
            const tile = KawadiTile.create({
                tileId: tileId++,
                tileType: tileType,
                x: pos.x,
                y: pos.y,
                radius: Q.TILE_SIZE
            });
            
            this.tiles.set(tile.tileId, tile);
            tiles.push(tile);
        }

        // Connect outer perimeter in a circle
        for (let i = 0; i < tiles.length; i++) {
            const nextIndex = (i + 1) % tiles.length;
            tiles[i].nextTile = tiles[nextIndex].tileId;
        }

        return { tiles, tileId };
    }

    createInnerPerimeter(startTileId) {
        let tileId = startTileId;
        const tiles = [];
        
        // Create inner perimeter tiles (8 tiles total)
        const positions = [
            { x: 200, y: 200 }, { x: 240, y: 200 }, { x: 280, y: 200 }, { x: 320, y: 200 },
            { x: 320, y: 240 }, { x: 320, y: 280 }, { x: 280, y: 280 }, { x: 240, y: 280 }
        ];

        for (let i = 0; i < positions.length; i++) {
            const tile = KawadiTile.create({
                tileId: tileId++,
                tileType: TILE_TYPE.REGULAR,
                x: positions[i].x,
                y: positions[i].y,
                radius: Q.TILE_SIZE
            });
            
            this.tiles.set(tile.tileId, tile);
            tiles.push(tile);
        }

        // Connect inner perimeter
        for (let i = 0; i < tiles.length; i++) {
            const nextIndex = (i + 1) % tiles.length;
            tiles[i].nextTile = tiles[nextIndex].tileId;
        }

        // Connect inner perimeter to goal
        tiles[0].nextTile = 0; // Goal tile ID

        return { tiles, tileId };
    }

    connectTeamHomesToBoard(teamHomes, outerTiles) {
        const teamColors = [TEAM_COLOR.RED, TEAM_COLOR.GREEN, TEAM_COLOR.BLUE, TEAM_COLOR.YELLOW];
        
        // Connect each team home to their corresponding outer perimeter entry point
        const entryPoints = [0, 4, 8, 12]; // Safe tiles on outer perimeter
        
        for (let i = 0; i < 4; i++) {
            const home = teamHomes.get(teamColors[i]);
            const entryTile = outerTiles[entryPoints[i]];
            home.nextTile = entryTile.tileId;
        }
    }

    getTile(tileId) {
        return this.tiles.get(tileId);
    }

    playerJoined(viewId) {
        console.log("Player joined:", viewId);
        
        // Assign team color
        const availableColors = [TEAM_COLOR.RED, TEAM_COLOR.GREEN, TEAM_COLOR.BLUE, TEAM_COLOR.YELLOW];
        const usedColors = Array.from(this.players.values()).map(p => p.teamColor);
        const teamColor = availableColors.find(c => !usedColors.includes(c)) || TEAM_COLOR.RED;

        // Create player
        const player = KawadiPlayer.create({
            teamColor: teamColor,
            viewId: viewId
        });
        this.players.set(viewId, player);

        // Create pieces for player
        const homeTile = this.findHomeTile(teamColor);
        for (let i = 0; i < Q.NUM_PIECES_PER_PLAYER; i++) {
            const piece = KawadiPiece.create({
                pieceId: viewId * 10 + i,
                whereId: homeTile.tileId,
                ownerId: teamColor,
                x: homeTile.x + (i % 2) * 20 - 10,
                y: homeTile.y + Math.floor(i / 2) * 20 - 10
            });
            player.myPieces.push(piece);
            homeTile.addPiece(piece);
        }

        this.publish("game", "playerJoined", { viewId, teamColor });

        // Auto-start game when we have 2 or more players
        if (this.players.size >= 2 && !this.gameStarted) {
            this.startGame();
        }
    }

    playerLeft(viewId) {
        console.log("Player left:", viewId);
        const player = this.players.get(viewId);
        if (player) {
            // Remove pieces from board
            for (const piece of player.myPieces) {
                const tile = this.getTile(piece.whereId);
                if (tile) {
                    tile.removePiece(piece);
                }
            }
            this.players.delete(viewId);
        }
        this.publish("game", "playerLeft", { viewId });
    }

    findHomeTile(teamColor) {
        // Use the teamHomes map to find the correct home tile
        return this.teamHomes.get(teamColor) || this.tiles.get(1);
    }

    startGame() {
        // Validate minimum players
        if (this.players.size < 2) {
            console.log("Need at least 2 players to start game");
            return;
        }

        // Validate game not already started
        if (this.gameStarted) {
            console.log("Game already started");
            return;
        }

        this.gameStarted = true;
        this.gameState = GAME_STATE.CURRENTPLAYER_THROW;
        this.currentRemainingThrows = 1;
        this.publish("game", "gameStarted", { currentPlayer: this.currentPlayerColor });
    }

    throwShells(data) {
        const { viewId } = data;
        const player = this.players.get(viewId);
        
        // Validate player exists and it's their turn
        if (!player || player.teamColor !== this.currentPlayerColor) {
            console.log("Invalid player or not their turn");
            return;
        }

        // Validate game state allows throwing
        if (this.gameState !== GAME_STATE.CURRENTPLAYER_THROW && 
            this.gameState !== GAME_STATE.CURRENTPLAYER_THROW_OR_MOVE) {
            console.log("Cannot throw shells in current game state");
            return;
        }

        // Validate player has remaining throws
        if (this.currentRemainingThrows <= 0) {
            console.log("No remaining throws");
            return;
        }

        // Throw shells
        let shellResult = 0;
        for (const shell of this.shells) {
            shell.throw();
            shellResult += shell.getValue();
        }

        if (shellResult === 0) {
            shellResult = 8; // Special rule: all zeros = 8
        }

        this.currentThrows.push(shellResult);
        this.currentRemainingThrows -= 1;

        // Bonus throw for 4 or 8
        if (shellResult === 4 || shellResult === 8) {
            this.currentRemainingThrows += 1;
        }

        // Check for valid moves
        const hasValidMove = this.hasValidMove(player);
        if (!hasValidMove) {
            if (this.currentRemainingThrows < 1) {
                this.nextTurn();
            } else {
                this.gameState = GAME_STATE.CURRENTPLAYER_THROW;
                this.piecesWithMoves = [];
            }
        } else {
            if (this.currentRemainingThrows > 0) {
                this.gameState = GAME_STATE.CURRENTPLAYER_THROW_OR_MOVE;
            } else {
                this.gameState = GAME_STATE.CURRENTPLAYER_MOVE;
            }

            // Find valid pieces for this throw
            this.piecesWithMoves = [];
            for (const piece of player.myPieces) {
                if (this.isMoveValid(piece, shellResult)) {
                    this.piecesWithMoves.push(piece);
                }
            }

            this.selectedThrowIndex = this.currentThrows.length - 1;
        }

        this.publish("game", "shellsThrown", {
            result: shellResult,
            currentThrows: this.currentThrows,
            remainingThrows: this.currentRemainingThrows,
            validPieces: this.piecesWithMoves.map(p => p.pieceId)
        });
    }

    movePiece(data) {
        const { viewId, pieceId } = data;
        const player = this.players.get(viewId);
        
        // Validate player exists and it's their turn
        if (!player || player.teamColor !== this.currentPlayerColor) {
            console.log("Invalid player or not their turn");
            return;
        }

        // Validate game state allows moving
        if (this.gameState !== GAME_STATE.CURRENTPLAYER_MOVE && 
            this.gameState !== GAME_STATE.CURRENTPLAYER_THROW_OR_MOVE) {
            console.log("Cannot move pieces in current game state");
            return;
        }

        // Validate piece exists and belongs to player
        const piece = player.myPieces.find(p => p.pieceId === pieceId);
        if (!piece) {
            console.log("Piece not found or doesn't belong to player");
            return;
        }

        // Validate piece is in valid moves list
        if (!this.piecesWithMoves.includes(piece)) {
            console.log("Piece is not in valid moves list");
            return;
        }

        // Validate throw selection
        if (this.selectedThrowIndex < 0 || this.selectedThrowIndex >= this.currentThrows.length) {
            console.log("Invalid throw selection");
            return;
        }

        const moveDistance = this.currentThrows[this.selectedThrowIndex];
        if (!this.isMoveValid(piece, moveDistance)) {
            console.log("Invalid move for this piece");
            return;
        }

        // Execute move
        this.executeMove(piece, moveDistance);
        
        // Remove used throw
        this.currentThrows.splice(this.selectedThrowIndex, 1);

        // Update game state
        if (this.currentThrows.length > 0) {
            this.selectedThrowIndex = this.currentThrows.length - 1;
            this.piecesWithMoves = [];
            for (const p of player.myPieces) {
                if (this.isMoveValid(p, this.currentThrows[this.selectedThrowIndex])) {
                    this.piecesWithMoves.push(p);
                }
            }
        } else {
            this.selectedThrowIndex = -1;
        }

        const hasValidMove = this.hasValidMove(player);
        if (this.currentRemainingThrows > 0) {
            this.gameState = hasValidMove ? GAME_STATE.CURRENTPLAYER_THROW_OR_MOVE : GAME_STATE.CURRENTPLAYER_THROW;
        } else {
            if (hasValidMove) {
                this.gameState = GAME_STATE.CURRENTPLAYER_MOVE;
            } else {
                this.nextTurn();
            }
        }

        this.publish("game", "pieceMoved", {
            pieceId: pieceId,
            newPosition: { x: piece.x, y: piece.y, tileId: piece.whereId }
        });
    }

    selectThrow(data) {
        const { viewId, throwIndex } = data;
        const player = this.players.get(viewId);
        
        // Validate player exists and it's their turn
        if (!player || player.teamColor !== this.currentPlayerColor) {
            console.log("Invalid player or not their turn");
            return;
        }

        // Validate throw index is valid
        if (throwIndex >= 0 && throwIndex < this.currentThrows.length) {
            this.selectedThrowIndex = throwIndex;
            this.publish("game", "throwSelected", { throwIndex });
        } else {
            console.log("Invalid throw index");
        }
    }

    isMoveValid(piece, distance) {
        const currentTile = this.getTile(piece.whereId);
        if (!currentTile) return false;

        // Validate distance
        if (distance <= 0 || distance > 8) return false;

        // Check if piece can move from current position
        if (currentTile.tileType === TILE_TYPE.GOAL) return false;

        // Trace the path to see if move is valid
        const path = this.tracePath(currentTile, distance, piece);
        if (!path || path.length === 0) return false;

        const destination = path[path.length - 1];
        
        // Check if destination is valid
        if (!destination) return false;

        // Check for collision with own pieces
        if (this.hasCollisionWithOwnPieces(destination, piece)) return false;

        return true;
    }

    tracePath(startTile, distance, piece) {
        const path = [startTile];
        let currentTile = startTile;
        
        for (let i = 0; i < distance; i++) {
            const nextTileId = currentTile.getNextPlace(piece, this.players.get(piece.ownerId));
            const nextTile = this.getTile(nextTileId);
            
            if (!nextTile) {
                // Path blocked or invalid
                return null;
            }
            
            path.push(nextTile);
            currentTile = nextTile;
        }
        
        return path;
    }

    hasCollisionWithOwnPieces(tile, piece) {
        // Check if tile has pieces from the same team
        for (const otherPiece of tile.piecesHere) {
            if (otherPiece.ownerId === piece.ownerId) {
                return true;
            }
        }
        return false;
    }

    hasValidMove(player) {
        for (const piece of player.myPieces) {
            for (const throwValue of this.currentThrows) {
                if (this.isMoveValid(piece, throwValue)) {
                    return true;
                }
            }
        }
        return false;
    }

    executeMove(piece, distance) {
        const currentTile = this.getTile(piece.whereId);
        if (!currentTile) return;

        // Trace the complete path
        const path = this.tracePath(currentTile, distance, piece);
        if (!path || path.length < 2) return;

        const destination = path[path.length - 1];
        const player = this.players.get(piece.ownerId);

        // Handle piece collision and cutting
        this.handlePieceCollision(piece, destination, player);

        // Move the piece
        currentTile.removePiece(piece);
        destination.addPiece(piece);
        piece.move(destination);

        // Check for win condition
        if (player && player.checkIfWon()) {
            this.gameState = GAME_STATE.ENDGAME;
            this.publish("game", "playerWon", { winner: piece.ownerId });
            return;
        }

        // Check for special tile effects
        this.handleSpecialTileEffects(piece, destination, player);
    }

    handlePieceCollision(piece, destination, movingPlayer) {
        // Only handle collisions on regular tiles
        if (destination.tileType !== TILE_TYPE.REGULAR) return;

        // Check for opponent pieces to cut
        const piecesToCut = [];
        for (const otherPiece of destination.piecesHere) {
            if (otherPiece.ownerId !== piece.ownerId) {
                piecesToCut.push(otherPiece);
            }
        }

        // Cut opponent pieces
        for (const cutPiece of piecesToCut) {
            this.cutPiece(cutPiece, movingPlayer);
        }
    }

    cutPiece(cutPiece, cuttingPlayer) {
        const cutPlayer = this.players.get(cutPiece.ownerId);
        if (!cutPlayer) return;

        // Find the cut piece's home tile
        const homeTile = this.teamHomes.get(cutPlayer.teamColor);
        if (!homeTile) return;

        // Remove piece from current location
        const currentTile = this.getTile(cutPiece.whereId);
        if (currentTile) {
            currentTile.removePiece(cutPiece);
        }

        // Send piece back to home
        cutPiece.move(homeTile);
        homeTile.addPiece(cutPiece);

        // Promote the cutting player
        cuttingPlayer.isPromoted = true;
        this.currentRemainingThrows += 1;

        // Publish cut event
        this.publish("game", "pieceCut", {
            cutPieceId: cutPiece.pieceId,
            cuttingPlayer: cuttingPlayer.teamColor,
            cutPlayer: cutPlayer.teamColor
        });
    }

    handleSpecialTileEffects(piece, destination, player) {
        // Handle safe zone effects
        if (destination.tileType === TILE_TYPE.SAFE) {
            // Pieces in safe zones cannot be cut
            this.publish("game", "pieceInSafeZone", {
                pieceId: piece.pieceId,
                tileId: destination.tileId
            });
        }

        // Handle goal effects
        if (destination.tileType === TILE_TYPE.GOAL) {
            this.publish("game", "pieceReachedGoal", {
                pieceId: piece.pieceId,
                player: player.teamColor
            });
        }
    }

    nextTurn() {
        const playerColors = Array.from(this.players.values()).map(p => p.teamColor);
        const currentIndex = playerColors.indexOf(this.currentPlayerColor);
        const nextIndex = (currentIndex + 1) % playerColors.length;
        
        this.currentPlayerColor = playerColors[nextIndex];
        this.currentRemainingThrows = 1;
        this.currentThrows = [];
        this.selectedThrowIndex = -1;
        this.piecesWithMoves = [];
        this.gameState = GAME_STATE.CURRENTPLAYER_THROW;

        this.publish("game", "turnChanged", { currentPlayer: this.currentPlayerColor });
    }
}

KawadiGame.register("KawadiGame");
