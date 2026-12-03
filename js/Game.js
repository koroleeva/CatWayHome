
import { Player } from "./Player.js";
import { Input } from "./input.js";
import { intersects } from "./collision.js";

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");

        this.width = canvas.width;
        this.height = canvas.height;

        this.worldWidth = 1800;
        this.cameraX = 0;

        this.input = new Input();
        this.player = new Player(40, 414);

        this.state = "ready";
        this.score = 0;
        this.elapsedTime = 0;

        this.bestScore = this.loadRecord("cat-best-score-v2");
        this.bestTime = this.loadRecord("cat-best-time-v2");

        this.lastTime = null;
        this.frameId = null;

        this.scoreElement = document.getElementById("score");
        this.bestElement = document.getElementById("best-score");
        this.timerElement = document.getElementById("timer");
        this.bestTimeElement = document.getElementById("best-time");

        this.overlay = document.getElementById("overlay");
        this.messageTitle = document.getElementById("message-title");
        this.messageText = document.getElementById("message-text");

        this.startButton = document.getElementById("start-btn");
        this.pauseButton = document.getElementById("pause-btn");
        this.restartButton = document.getElementById("restart-btn");

        // Восемь платформ
        this.platforms = [
            { x: 0, y: 450, width: 190, height: 90 },
            { x: 260, y: 390, width: 160, height: 150 },
            { x: 490, y: 320, width: 150, height: 220 },
            { x: 720, y: 380, width: 170, height: 160 },
            { x: 960, y: 300, width: 150, height: 240 },
            { x: 1190, y: 360, width: 150, height: 180 },
            { x: 1420, y: 410, width: 130, height: 130 },
            { x: 1630, y: 450, width: 170, height: 90 }
        ];

        // Шипы между платформами
        this.hazards = [];

        for (let i = 0; i < this.platforms.length - 1; i++) {
            const current = this.platforms[i];
            const next = this.platforms[i + 1];

            const x = current.x + current.width;

            this.hazards.push({
                x: x,
                y: 510,
                width: next.x - x,
                height: 30
            });
        }

        // Домик котика
        this.finish = {
            x: 1710,
            y: 380,
            width: 70,
            height: 70
        };

        // Звёзды
        this.stars = Array.from({ length: 100 }, () => ({
            x: Math.random() * this.worldWidth,
            y: Math.random() * 270,
            size: Math.random() * 1.8 + 0.5
        }));

        this.loop = this.loop.bind(this);

        this.resetLevel();
        this.bindEvents();
        this.updateInterface();
        this.render();
    }

    bindEvents() {
        this.startButton.addEventListener("click", () => {
            if (this.state === "paused") {
                this.resume();
            } else {
                this.start();
            }
        });

        this.pauseButton.addEventListener("click", () => {
            if (this.state === "running") {
                this.pause();
            } else if (this.state === "paused") {
                this.resume();
            }
        });

        this.restartButton.addEventListener("click", () => {
            this.start();
        });

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                this.input.clear();
                this.pause();
            }
        });

        window.addEventListener("blur", () => {
            this.pause();
        });
    }

    resetLevel() {
        this.player.reset(40, 414);
        this.player.grounded = true;

        this.score = 0;
        this.elapsedTime = 0;
        this.cameraX = 0;

        // Пять рыбок
        this.items = [
            { x: 325, y: 345, width: 30, height: 24, collected: false },
            { x: 550, y: 275, width: 30, height: 24, collected: false },
            { x: 790, y: 335, width: 30, height: 24, collected: false },
            { x: 1020, y: 255, width: 30, height: 24, collected: false },
            { x: 1250, y: 315, width: 30, height: 24, collected: false }
        ];

        this.input.clear();
        this.updateInterface();
    }

    start() {
        this.stopLoop();
        this.resetLevel();

        this.state = "running";
        this.input.setActive(true);

        this.overlay.classList.add("hidden");
        this.updateInterface();

        this.restartButton.blur();
        this.startButton.blur();

        this.render();
        this.startLoop();
    }

    pause() {
        if (this.state !== "running") return;

        this.state = "paused";
        this.stopLoop();
        this.input.setActive(false);

        this.showMessage(
            "Игра на паузе",
            "Котик немного отдыхает.",
            "Продолжить"
        );

        this.updateInterface();
    }

    resume() {
        if (this.state !== "paused") return;

        this.state = "running";
        this.input.setActive(true);

        this.overlay.classList.add("hidden");
        this.updateInterface();

        this.pauseButton.blur();
        this.startButton.blur();

        this.startLoop();
    }

    startLoop() {
        if (this.frameId !== null) return;

        this.lastTime = null;
        this.frameId = requestAnimationFrame(this.loop);
    }

    stopLoop() {
        if (this.frameId !== null) {
            cancelAnimationFrame(this.frameId);
        }

        this.frameId = null;
        this.lastTime = null;
    }

    loop(time) {
        this.frameId = null;

        if (this.state !== "running") return;

        if (this.lastTime === null) {
            this.lastTime = time;
        }

        const dt = Math.min(
            (time - this.lastTime) / 1000,
            1 / 30
        );

        this.lastTime = time;

        if (dt > 0) {
            this.update(dt);
        }

        this.render();

        if (this.state === "running") {
            this.frameId = requestAnimationFrame(this.loop);
        }
    }

    update(dt) {
        this.elapsedTime += dt;

        this.player.update(
            dt,
            this.input,
            this.platforms,
            this.worldWidth
        );

        // Камера следует за персонажем
        const targetCamera =
            this.player.x + this.player.width / 2 - this.width / 2;

        this.cameraX = Math.max(
            0,
            Math.min(
                targetCamera,
                this.worldWidth - this.width
            )
        );

        // Сбор рыбок
        for (const item of this.items) {
            if (!item.collected && intersects(this.player, item)) {
                item.collected = true;
                this.score++;

                this.saveBestScore();
            }
        }

        this.updateInterface();

        // Проверка опасных зон
        for (const hazard of this.hazards) {
            if (intersects(this.player, hazard)) {
                this.lose();
                return;
            }
        }

        // Падение за пределы уровня
        if (this.player.y > this.height) {
            this.lose();
            return;
        }

        // Победа
        if (
            this.score === this.items.length &&
            intersects(this.player, this.finish)
        ) {
            this.win();
        }
    }

    win() {
        this.state = "won";
        this.stopLoop();
        this.input.setActive(false);

        this.saveBestScore();

        let newRecord = false;

        if (
            this.bestTime === 0 ||
            this.elapsedTime < this.bestTime
        ) {
            this.bestTime = this.elapsedTime;
            this.saveRecord("cat-best-time-v2", this.bestTime);
            newRecord = true;
        }

        this.showMessage(
            "Победа! 🐾",
            `Котик вернулся домой за ${this.elapsedTime.toFixed(1)} с!`
                + (newRecord ? " Новый рекорд!" : ""),
            "Играть снова"
        );

        this.updateInterface();
    }

    lose() {
        this.state = "lost";
        this.stopLoop();
        this.input.setActive(false);

        this.saveBestScore();

        this.showMessage(
            "Ой, котик упал!",
            `Собрано рыбок: ${this.score}/5. Попробуй ещё раз!`,
            "Заново"
        );

        this.updateInterface();
    }

    showMessage(title, text, buttonText) {
        this.messageTitle.textContent = title;
        this.messageText.textContent = text;
        this.startButton.textContent = buttonText;

        this.overlay.classList.remove("hidden");
    }

    loadRecord(key) {
        try {
            const value = Number(localStorage.getItem(key));

            return Number.isFinite(value) && value >= 0
                ? value
                : 0;
        } catch {
            return 0;
        }
    }

    saveRecord(key, value) {
        try {
            localStorage.setItem(key, String(value));
        } catch {
            // Игра работает даже без доступа к хранилищу
        }
    }

    saveBestScore() {
        if (this.score > this.bestScore) {
            this.bestScore = this.score;

            this.saveRecord(
                "cat-best-score-v2",
                this.bestScore
            );
        }
    }

    updateInterface() {
        this.scoreElement.textContent = this.score;
        this.bestElement.textContent = this.bestScore;

        this.timerElement.textContent =
            this.elapsedTime.toFixed(1);

        this.bestTimeElement.textContent =
            this.bestTime > 0
                ? `${this.bestTime.toFixed(1)} с`
                : "—";

        this.pauseButton.textContent =
            this.state === "paused" ? "Продолжить" : "Пауза";

        this.pauseButton.disabled =
            this.state !== "running" &&
            this.state !== "paused";
    }

    render() {
        const ctx = this.ctx;

        this.drawBackground();

        ctx.save();

        // Смещение игрового мира относительно камеры
        ctx.translate(-this.cameraX, 0);

        this.drawPlatforms();
        this.drawHazards();
        this.drawItems();
        this.drawFinish();

        this.player.draw(ctx);

        ctx.restore();

        this.drawProgress();
    }

    drawBackground() {
        const ctx = this.ctx;

        // Ночное небо
        const gradient = ctx.createLinearGradient(
            0, 0, 0, this.height
        );

        gradient.addColorStop(0, "#151229");
        gradient.addColorStop(0.5, "#49365f");
        gradient.addColorStop(1, "#b08cae");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // Звёзды
        ctx.fillStyle = "#fff0d5";

        for (const star of this.stars) {
            ctx.beginPath();
            ctx.arc(
                star.x - this.cameraX * 0.25,
                star.y,
                star.size,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }

        // Луна
        ctx.save();

        ctx.shadowColor = "#ffe5b3";
        ctx.shadowBlur = 40;
        ctx.fillStyle = "#ffe5b3";

        ctx.beginPath();
        ctx.arc(790 - this.cameraX * 0.15, 95, 43, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Дальний силуэт города
        for (let i = 0; i < 32; i++) {
            const x = i * 70 - this.cameraX * 0.35;
            const h = 100 + (i * 47) % 190;
            const y = this.height - h;

            ctx.fillStyle = "#514260";
            ctx.fillRect(x, y, 62, h);

            for (let row = y + 15; row < this.height; row += 30) {
                for (let col = 10; col < 50; col += 20) {
                    ctx.fillStyle =
                        (i + row + col) % 3 === 0
                            ? "#d6b98b"
                            : "#6c587e";

                    ctx.fillRect(x + col, row, 9, 13);
                }
            }
        }

        // Ближний силуэт города
        for (let i = 0; i < 24; i++) {
            const x = i * 100 - this.cameraX * 0.6;
            const h = 70 + (i * 63) % 140;
            const y = this.height - h;

            ctx.fillStyle = "#3d324f";
            ctx.fillRect(x, y, 85, h);

            ctx.fillStyle = "#4b3d5e";
            ctx.fillRect(x - 3, y, 91, 5);

            for (let row = y + 20; row < this.height; row += 35) {
                for (let col = 12; col < 65; col += 25) {
                    ctx.fillStyle =
                        (i + row + col) % 4 === 0
                            ? "#c7a57f"
                            : "#584764";

                    ctx.fillRect(x + col, row, 10, 15);
                }
            }
        }
    }

    drawPlatforms() {
        const ctx = this.ctx;

        for (const p of this.platforms) {
            // Стены
            const gradient = ctx.createLinearGradient(
                p.x, p.y, p.x + p.width, p.y
            );

            gradient.addColorStop(0, "#39304f");
            gradient.addColorStop(1, "#292239");

            ctx.fillStyle = gradient;
            ctx.fillRect(p.x, p.y, p.width, p.height);

            // Крыша
            ctx.fillStyle = "#b09acb";
            ctx.fillRect(p.x, p.y, p.width, 9);

            ctx.fillStyle = "#716083";
            ctx.fillRect(p.x, p.y + 9, p.width, 5);

            // Декоративные линии на стенах
            ctx.fillStyle = "#ffffff08";

            for (let y = p.y + 25; y < this.height; y += 20) {
                ctx.fillRect(p.x, y, p.width, 1);
            }

            // Окна
            for (let x = p.x + 18; x < p.x + p.width - 15; x += 35) {
                for (let y = p.y + 30; y < this.height - 22; y += 45) {
                    ctx.fillStyle = "#241d35";
                    ctx.fillRect(x - 3, y - 3, 22, 28);

                    ctx.fillStyle = "#e4bc85";
                    ctx.fillRect(x, y, 16, 22);

                    ctx.fillStyle = "#594665";
                    ctx.fillRect(x + 7, y, 2, 22);
                    ctx.fillRect(x, y + 10, 16, 2);

                    ctx.fillStyle = "#877292";
                    ctx.fillRect(x - 4, y + 22, 24, 3);
                }
            }
        }
    }

    drawHazards() {
        const ctx = this.ctx;

        for (const h of this.hazards) {
            const count = Math.ceil(h.width / 15);
            const spikeWidth = h.width / count;

            ctx.fillStyle = "#dc7897";

            for (let i = 0; i < count; i++) {
                const x = h.x + i * spikeWidth;

                ctx.beginPath();
                ctx.moveTo(x, h.y + h.height);
                ctx.lineTo(x + spikeWidth / 2, h.y);
                ctx.lineTo(x + spikeWidth, h.y + h.height);
                ctx.closePath();
                ctx.fill();
            }
        }
    }

    drawItems() {
        const ctx = this.ctx;

        for (const item of this.items) {
            if (item.collected) continue;

            ctx.save();

            ctx.translate(
                item.x + item.width / 2,
                item.y + item.height / 2
            );

            ctx.shadowColor = "#ffce85";
            ctx.shadowBlur = 18;

            ctx.fillStyle = "#ffc985";

            // Тело рыбки
            ctx.beginPath();
            ctx.ellipse(3, 0, 11, 7, 0, 0, Math.PI * 2);
            ctx.fill();

            // Хвост
            ctx.beginPath();
            ctx.moveTo(-5, 0);
            ctx.lineTo(-15, -9);
            ctx.lineTo(-15, 9);
            ctx.closePath();
            ctx.fill();

            ctx.shadowBlur = 0;

            // Глаз
            ctx.fillStyle = "#47344c";
            ctx.beginPath();
            ctx.arc(9, -2, 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    drawFinish() {
        const ctx = this.ctx;
        const f = this.finish;

        // Стены домика
        ctx.fillStyle = "#e0b6a6";
        ctx.fillRect(f.x + 5, f.y + 28, 60, 42);

        // Крыша
        ctx.fillStyle = "#805575";

        ctx.beginPath();
        ctx.moveTo(f.x - 5, f.y + 30);
        ctx.lineTo(f.x + 35, f.y);
        ctx.lineTo(f.x + 75, f.y + 30);
        ctx.closePath();
        ctx.fill();

        // Дверь
        ctx.fillStyle = this.score === this.items.length
            ? "#ffe4a1"
            : "#58435f";

        ctx.beginPath();
        ctx.arc(f.x + 35, f.y + 50, 12, Math.PI, 0);
        ctx.rect(f.x + 23, f.y + 50, 24, 20);
        ctx.fill();

        // Надпись
        ctx.fillStyle = "#fff0d5";
        ctx.font = "bold 13px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            this.score === this.items.length
                ? "ДОМОЙ!"
                : `${this.score}/${this.items.length}`,
            f.x + 35,
            f.y - 10
        );
    }

    drawProgress() {
        const ctx = this.ctx;

        const progress = Math.max(
            0,
            Math.min(
                1,
                (this.player.x - 40) / (this.finish.x - 40)
            )
        );

        ctx.save();

        // Панель прогресса
        ctx.fillStyle = "#171326bb";
        ctx.fillRect(20, 20, 230, 55);

        ctx.fillStyle = "#e3c9ff";
        ctx.font = "12px Arial";
        ctx.textAlign = "left";
        ctx.fillText("Путь домой", 32, 39);

        ctx.textAlign = "right";
        ctx.fillText(
            `${Math.round(progress * 100)}%`,
            238,
            39
        );

        // Полоса прогресса
        ctx.fillStyle = "#514260";
        ctx.fillRect(32, 50, 206, 8);

        ctx.fillStyle = "#c9a9f0";
        ctx.fillRect(32, 50, 206 * progress, 8);

        ctx.restore();
    }
}
