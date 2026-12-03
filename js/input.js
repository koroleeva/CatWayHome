
export class Input {
    constructor() {
        this.keys = new Set();
        this.jumpRequested = false;
        this.active = false;

        const controls = [
            "ArrowLeft", "ArrowRight",
            "KeyA", "KeyD", "Space", "KeyW"
        ];

        window.addEventListener("keydown", (event) => {
            if (!controls.includes(event.code)) return;
            if (!this.active) return;

            event.preventDefault();

            if (
                (event.code === "Space" || event.code === "KeyW")
                && !event.repeat
            ) {
                this.jumpRequested = true;
            }

            this.keys.add(event.code);
        });

        window.addEventListener("keyup", (event) => {
            this.keys.delete(event.code);
        });

        window.addEventListener("blur", () => {
            this.clear();
        });

        this.bindButton("left-btn", "ArrowLeft");
        this.bindButton("right-btn", "ArrowRight");
        this.bindButton("jump-btn", "Space");
    }

    bindButton(id, key) {
        const button = document.getElementById(id);

        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();

            if (!this.active) return;

            button.setPointerCapture(event.pointerId);
            this.keys.add(key);

            if (key === "Space") {
                this.jumpRequested = true;
            }
        });

        const release = () => {
            this.keys.delete(key);
        };

        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
    }

    get left() {
        return this.keys.has("ArrowLeft")
            || this.keys.has("KeyA");
    }

    get right() {
        return this.keys.has("ArrowRight")
            || this.keys.has("KeyD");
    }

    consumeJump() {
        const requested = this.jumpRequested;
        this.jumpRequested = false;
        return requested;
    }

    setActive(active) {
        this.active = active;
        this.clear();
    }

    clear() {
        this.keys.clear();
        this.jumpRequested = false;
    }
}
