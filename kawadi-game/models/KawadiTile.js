// Kawadi Tile Model
// Represents individual tiles on the game board

class KawadiTile extends Multisynq.Model {
    init(options = {}) {
        this.tileId = options.tileId || 0;
        this.tileType = options.tileType || TILE_TYPE.REGULAR;
        this.x = options.x || 0;
        this.y = options.y || 0;
        this.nextTile = options.nextTile || null;
        this.nextPromotedTile = options.nextPromotedTile || null;
        this.promotedTeamColor = options.promotedTeamColor || TEAM_COLOR.NONE;
        this.isCrossroad = options.isCrossroad || false;
        this.piecesHere = [];
        this.radius = options.radius || Q.TILE_SIZE / 2;
    }

    addPiece(piece) {
        this.piecesHere.push(piece);
    }

    removePiece(piece) {
        const index = this.piecesHere.indexOf(piece);
        if (index >= 0) {
            this.piecesHere.splice(index, 1);
        }
    }

    getNextPlace(piece, player) {
        if (this.isCrossroad && piece.ownerId === this.promotedTeamColor && 
            player.isPromoted && this.nextPromotedTile !== null) {
            return this.nextPromotedTile;
        }
        return this.nextTile;
    }
}

KawadiTile.register("KawadiTile");
