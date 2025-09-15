// Main Kawadi Game Entry Point
// Loads all models, views, and starts the game session

// Start the game
Multisynq.Session.join({
    apiKey: "2gnolfbXhI9CjCtXbf47NBjNxSPgQVT6qFMq7AdG1l", 
    appId: "com.metiscoda.multisynq.kawadi",
    name: Multisynq.App.autoSession(),
    password: Multisynq.App.autoPassword(),
    model: KawadiGame,
    view: KawadiView
});
