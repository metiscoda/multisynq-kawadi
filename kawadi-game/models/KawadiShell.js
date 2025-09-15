// Kawadi Shell Model
// Represents the shells used for throwing to determine movement

class KawadiShell extends Multisynq.Model {
    init() {
        this.value = 0;
        this.thrown = false;
    }

    throw() {
        this.value = Math.floor(this.random() * 2); // 0 or 1
        this.thrown = true;
    }

    getValue() {
        return this.thrown ? this.value : 0;
    }

    reset() {
        this.value = 0;
        this.thrown = false;
    }
}

KawadiShell.register("KawadiShell");
