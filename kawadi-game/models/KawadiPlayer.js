// Kawadi Player Model
// Represents a player in the game with their pieces and state

class KawadiPlayer extends Multisynq.Model {
    init(options = {}) {
        this.teamColor = options.teamColor || TEAM_COLOR.NONE;
        this.teamHome = options.teamHome || 0;
        this.isPromoted = false;
        this.myPieces = [];
        this.viewId = options.viewId || null;
    }

    checkIfWon() {
        for (const piece of this.myPieces) {
            const tile = this.game.getTile(piece.whereId);
            if (tile.tileType !== TILE_TYPE.GOAL) {
                return false;
            }
        }
        return true;
    }

    get game() {
        return this.wellKnownModel("gameRoot");
    }
}

KawadiPlayer.register("KawadiPlayer");
