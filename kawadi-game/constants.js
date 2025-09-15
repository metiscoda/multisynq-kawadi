// Game Constants
const Q = Multisynq.Constants;
Q.BOARD_SIZE = 480;
Q.TILE_SIZE = 30;
Q.PIECE_SIZE = 20;
Q.NUM_PIECES_PER_PLAYER = 4;
Q.NUM_SHELLS = 4;

// Game States
const GAME_STATE = {
    NONE: 0,
    INITIALIZED: 1,
    CURRENTPLAYER_THROW: 2,
    CURRENTPLAYER_THROW_OR_MOVE: 3,
    CURRENTPLAYER_MOVE: 4,
    ENDGAME: 5
};

// Team Colors
const TEAM_COLOR = {
    NONE: 0,
    RED: 1,
    GREEN: 2,
    BLUE: 3,
    YELLOW: 4
};

// Tile Types
const TILE_TYPE = {
    REGULAR: 0,
    HOME: 1,
    SAFE: 2,
    GOAL: 3
};
