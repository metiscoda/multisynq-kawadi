# Multiplayer Kawadi Game

A traditional Indian board game implemented with Multisynq for real-time multiplayer gameplay.

## Game Rules

Kawadi is similar to Ludo/Parcheesi with these key mechanics:
- **4 players** with different colored pieces (Red, Green, Blue, Yellow)
- **Shell throwing** - 4 shells that show 0 or 1 each (like dice)
- **Piece movement** around a circular track to reach the center goal
- **Safe zones** that protect pieces from being sent home
- **Collision system** - landing on opponent's piece sends it back to home
- **Promotion system** - cutting opponent pieces grants extra throws
- **Win condition** - get all 4 pieces to the central goal first

## File Structure

```
kawadi-game/
├── kawadi-game.html          # Main HTML file
├── constants.js              # Game constants and enums
├── main.js                   # Game entry point
├── models/                   # Multisynq Model classes
│   ├── KawadiShell.js       # Shell throwing mechanics
│   ├── KawadiTile.js        # Board tiles
│   ├── KawadiPiece.js       # Game pieces
│   ├── KawadiPlayer.js      # Player state
│   └── KawadiGame.js        # Main game logic
└── views/                    # Multisynq View classes
    └── KawadiView.js        # Rendering and user input
```

## Setup

1. Get a free API key from [multisynq.io/coder](https://multisynq.io/coder)
2. Replace `"your_api_key_here"` in `main.js` with your actual API key
3. Open `kawadi-game.html` in a web browser
4. Share the URL with other players to start a multiplayer game!

## How to Play

1. **Join the game** - Open the URL in your browser
2. **Throw shells** - Click to throw the 4 shells and see your result
3. **Move pieces** - Click on your pieces to move them around the board
4. **Cut opponents** - Land on opponent pieces to send them home and get extra throws
5. **Reach the goal** - Get all 4 pieces to the center to win!

## Technical Details

- Built with **Multisynq** for synchronized multiplayer gameplay
- **Client-side deterministic** - no server-side game logic needed
- **Real-time synchronization** across all players
- **Event-driven architecture** using Multisynq's pub/sub system
- **Canvas-based rendering** for smooth graphics
