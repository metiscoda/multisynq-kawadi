// Kawadi View
// Handles rendering and user input for the Kawadi game

class KawadiView extends Multisynq.View {
    constructor(model) {
        super(model);
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.viewId = null;
        this.myPlayer = null;
        
        this.setupEventListeners();
        this.subscribe("game", "playerJoined", this.onPlayerJoined);
        this.subscribe("game", "playerLeft", this.onPlayerLeft);
        this.subscribe("game", "gameStarted", this.onGameStarted);
        this.subscribe("game", "shellsThrown", this.onShellsThrown);
        this.subscribe("game", "pieceMoved", this.onPieceMoved);
        this.subscribe("game", "turnChanged", this.onTurnChanged);
        this.subscribe("game", "playerWon", this.onPlayerWon);
        this.subscribe("game", "pieceCut", this.onPieceCut);
        this.subscribe("game", "pieceInSafeZone", this.onPieceInSafeZone);
        this.subscribe("game", "pieceReachedGoal", this.onPieceReachedGoal);
        
        // Create lobby relay view
        this.lobbyRelay = new LobbyRelayView(this.wellKnownModel("lobbyRelay"));
        
        this.update();
    }

    setupEventListeners() {
        // Canvas click for piece selection
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            this.handleCanvasClick(x, y);
        });

        // Throw shells button
        document.getElementById('throwBtn').addEventListener('click', () => {
            this.publish("game", "throwShells", {
                viewId: this.viewId
            });
        });
    }

    handleCanvasClick(x, y) {
        if (!this.myPlayer) return;

        // Check if it's the player's turn and they need to throw shells
        if (this.model.gameState === GAME_STATE.CURRENTPLAYER_THROW || 
            this.model.gameState === GAME_STATE.CURRENTPLAYER_THROW_OR_MOVE) {
            if (this.model.currentRemainingThrows > 0) {
                this.publish("game", "throwShells", {
                    viewId: this.viewId
                });
                return;
            }
        }

        // Check if clicking on a piece to move
        if (this.model.gameState === GAME_STATE.CURRENTPLAYER_MOVE || 
            this.model.gameState === GAME_STATE.CURRENTPLAYER_THROW_OR_MOVE) {
            for (const piece of this.myPlayer.myPieces) {
                const tile = this.model.getTile(piece.whereId);
                if (tile) {
                    const distance = Math.sqrt((x - tile.x) ** 2 + (y - tile.y) ** 2);
                    if (distance < Q.PIECE_SIZE) {
                        this.publish("game", "movePiece", {
                            viewId: this.viewId,
                            pieceId: piece.pieceId
                        });
                        break;
                    }
                }
            }
        }
    }

    onPlayerJoined(data) {
        const { viewId, teamColor } = data;
        if (!this.viewId) {
            this.viewId = viewId;
            this.myPlayer = this.model.players.get(viewId);
        }
        
        const playerCount = this.model.players.size;
        if (playerCount === 1) {
            document.getElementById('gameStatus').textContent = 'Waiting for another player to join...';
        } else if (playerCount === 2) {
            document.getElementById('gameStatus').textContent = 'Game will start automatically!';
        }
        
        this.updatePlayerInfo();
    }

    onPlayerLeft(data) {
        this.updatePlayerInfo();
    }

    onGameStarted(data) {
        document.getElementById('gameStatus').textContent = 'Game Started! Throw shells to begin.';
        this.updatePlayerInfo();
    }

    onShellsThrown(data) {
        const { result, currentThrows, remainingThrows, validPieces } = data;
        document.getElementById('gameStatus').textContent = 
            `Threw ${result}! Remaining throws: ${remainingThrows}. Valid pieces: ${validPieces.length}`;
        this.updateThrowButton();
    }

    onPieceMoved(data) {
        this.update();
    }

    onTurnChanged(data) {
        const { currentPlayer } = data;
        const isMyTurn = this.myPlayer && this.myPlayer.teamColor === currentPlayer;
        document.getElementById('gameStatus').textContent = 
            isMyTurn ? 'Your turn! Throw shells.' : 'Waiting for other player...';
        this.updatePlayerInfo();
        this.updateThrowButton();
    }

    onPlayerWon(data) {
        const { winner } = data;
        const isMyWin = this.myPlayer && this.myPlayer.teamColor === winner;
        document.getElementById('gameStatus').textContent = 
            isMyWin ? 'You won!' : 'Game over!';
    }

    onPieceCut(data) {
        const { cutPieceId, cuttingPlayer, cutPlayer } = data;
        const isMyCut = this.myPlayer && this.myPlayer.teamColor === cuttingPlayer;
        const isMyPieceCut = this.myPlayer && this.myPlayer.teamColor === cutPlayer;
        
        if (isMyCut) {
            document.getElementById('gameStatus').textContent = 
                `You cut an opponent's piece! Extra throw earned!`;
        } else if (isMyPieceCut) {
            document.getElementById('gameStatus').textContent = 
                `Your piece was cut and sent home!`;
        }
        
        this.update();
    }

    onPieceInSafeZone(data) {
        const { pieceId, tileId } = data;
        const isMyPiece = this.myPlayer && this.myPlayer.myPieces.some(p => p.pieceId === pieceId);
        
        if (isMyPiece) {
            document.getElementById('gameStatus').textContent = 
                `Your piece is now in a safe zone!`;
        }
    }

    onPieceReachedGoal(data) {
        const { pieceId, player } = data;
        const isMyPiece = this.myPlayer && this.myPlayer.teamColor === player;
        
        if (isMyPiece) {
            document.getElementById('gameStatus').textContent = 
                `Your piece reached the goal!`;
        }
        
        this.update();
    }

    updatePlayerInfo() {
        const player1Info = document.getElementById('player1Info');
        const player2Info = document.getElementById('player2Info');
        
        const players = Array.from(this.model.players.values());
        const currentPlayer = this.model.currentPlayerColor;
        
        if (players.length > 0) {
            const player1 = players[0];
            player1Info.textContent = `Player 1 (${this.getColorName(player1.teamColor)})`;
            player1Info.className = `player player1 ${player1.teamColor === currentPlayer ? 'current-player' : ''}`;
        }
        
        if (players.length > 1) {
            const player2 = players[1];
            player2Info.textContent = `Player 2 (${this.getColorName(player2.teamColor)})`;
            player2Info.className = `player player2 ${player2.teamColor === currentPlayer ? 'current-player' : ''}`;
        }
    }

    updateThrowButton() {
        const throwBtn = document.getElementById('throwBtn');
        const isMyTurn = this.myPlayer && this.myPlayer.teamColor === this.model.currentPlayerColor;
        const canThrow = this.model.currentRemainingThrows > 0 && 
                        (this.model.gameState === GAME_STATE.CURRENTPLAYER_THROW || 
                         this.model.gameState === GAME_STATE.CURRENTPLAYER_THROW_OR_MOVE);
        
        if (isMyTurn && canThrow) {
            throwBtn.style.display = 'inline-block';
            throwBtn.textContent = `Throw Shells (${this.model.currentRemainingThrows} left)`;
        } else {
            throwBtn.style.display = 'none';
        }
    }

    getColorName(color) {
        const names = {
            [TEAM_COLOR.RED]: 'Red',
            [TEAM_COLOR.GREEN]: 'Green', 
            [TEAM_COLOR.BLUE]: 'Blue',
            [TEAM_COLOR.YELLOW]: 'Yellow'
        };
        return names[color] || 'Unknown';
    }

    update() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw board
        this.drawBoard();
        
        // Draw pieces
        this.drawPieces();
        
        // Draw UI
        this.drawUI();
    }

    drawBoard() {
        // Draw tiles
        for (const tile of this.model.tiles.values()) {
            this.ctx.fillStyle = this.getTileColor(tile);
            this.ctx.beginPath();
            this.ctx.arc(tile.x, tile.y, tile.radius, 0, 2 * Math.PI);
            this.ctx.fill();
            
            // Draw border with different colors for different tile types
            this.ctx.strokeStyle = this.getTileBorderColor(tile);
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            // Draw tile type indicator
            this.ctx.fillStyle = '#000';
            this.ctx.font = '10px Arial';
            this.ctx.textAlign = 'center';
            const typeIndicator = this.getTileTypeIndicator(tile);
            this.ctx.fillText(typeIndicator, tile.x, tile.y + 3);
        }
    }

    getTileBorderColor(tile) {
        switch (tile.tileType) {
            case TILE_TYPE.HOME: return '#8B4513';
            case TILE_TYPE.SAFE: return '#32CD32';
            case TILE_TYPE.GOAL: return '#FFD700';
            default: return '#333';
        }
    }

    getTileTypeIndicator(tile) {
        switch (tile.tileType) {
            case TILE_TYPE.HOME: return 'H';
            case TILE_TYPE.SAFE: return 'S';
            case TILE_TYPE.GOAL: return 'G';
            default: return '';
        }
    }

    getTileColor(tile) {
        switch (tile.tileType) {
            case TILE_TYPE.HOME: return '#f0f0f0';
            case TILE_TYPE.SAFE: return '#90EE90';
            case TILE_TYPE.GOAL: return '#FFD700';
            default: return '#FFFFFF';
        }
    }

    drawPieces() {
        for (const player of this.model.players.values()) {
            for (const piece of player.myPieces) {
                const isMyPiece = this.myPlayer && this.myPlayer.teamColor === player.teamColor;
                const isValidMove = this.model.piecesWithMoves.includes(piece);
                
                // Draw piece
                this.ctx.fillStyle = this.getPieceColor(player.teamColor);
                this.ctx.beginPath();
                this.ctx.arc(piece.x, piece.y, Q.PIECE_SIZE, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Draw border with different styles
                if (isValidMove && isMyPiece) {
                    // Highlight valid moves for current player
                    this.ctx.strokeStyle = '#FFD700';
                    this.ctx.lineWidth = 3;
                } else if (isMyPiece) {
                    // Highlight own pieces
                    this.ctx.strokeStyle = '#000';
                    this.ctx.lineWidth = 2;
                } else {
                    // Other players' pieces
                    this.ctx.strokeStyle = '#666';
                    this.ctx.lineWidth = 1;
                }
                this.ctx.stroke();
                
                // Draw piece number
                this.ctx.fillStyle = '#000';
                this.ctx.font = '10px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillText((piece.pieceId % 10).toString(), piece.x, piece.y + 3);
            }
        }
    }

    getPieceColor(teamColor) {
        const colors = {
            [TEAM_COLOR.RED]: '#FF6B6B',
            [TEAM_COLOR.GREEN]: '#4ECDC4',
            [TEAM_COLOR.BLUE]: '#45B7D1',
            [TEAM_COLOR.YELLOW]: '#FFA07A'
        };
        return colors[teamColor] || '#999';
    }

    drawUI() {
        // Draw current throws
        if (this.model.currentThrows.length > 0) {
            this.ctx.fillStyle = '#333';
            this.ctx.font = '16px Arial';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(`Throws: ${this.model.currentThrows.join(', ')}`, 10, 30);
        }
    }

    detach() {
        this.lobbyRelay.detach();
        this.lobbyRelay = null;
        super.detach();
    }
}
