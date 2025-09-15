// Kawadi Piece Model
// Represents individual game pieces that players move around the board

class KawadiPiece extends Multisynq.Model {
    init(options = {}) {
        this.pieceId = options.pieceId || 0;
        this.whereId = options.whereId || 0;
        this.ownerId = options.ownerId || TEAM_COLOR.NONE;
        this.x = options.x || 0;
        this.y = options.y || 0;
    }

    move(destination) {
        this.whereId = destination.tileId;
        this.x = destination.x;
        this.y = destination.y;
    }
}

KawadiPiece.register("KawadiPiece");
