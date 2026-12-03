
import { moveAndCollide } from "./collision.js";

export class Player {
    constructor(x, y) {
        this.width = 40;
        this.height = 36;

        this.speed = 260;
        this.jumpPower = 550;
        this.gravity = 1200;

        this.reset(x, y);
    }

    reset(x, y) {
        this.x = x;
        this.y = y;

        this.vx = 0;
        this.vy = 0;

        this.grounded = false;
        this.direction = 1;
    }

    update(dt, input, platforms, worldWidth) {
        this.vx = 0;

        // Движение
        if (input.left) {
            this.vx = -this.speed;
            this.direction = -1;
        }

        if (input.right) {
            this.vx = this.speed;
            this.direction = 1;
        }

        // Прыжок только с платформы
        if (input.consumeJump() && this.grounded) {
            this.vy = -this.jumpPower;
            this.grounded = false;
        }

        // Гравитация
        this.vy += this.gravity * dt;

        // Столкновения
        moveAndCollide(this, platforms, dt);

        // Границы всего игрового мира
        this.x = Math.max(
            0,
            Math.min(this.x, worldWidth - this.width)
        );
    }

    draw(ctx) {
        ctx.save();

        ctx.translate(
            this.x + this.width / 2,
            this.y
        );

        ctx.scale(this.direction, 1);

        // Хвост
        ctx.strokeStyle = "#252235";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(-14, 25);
        ctx.quadraticCurveTo(-28, 25, -24, 10);
        ctx.stroke();

        // Тело
        ctx.fillStyle = "#252235";
        ctx.beginPath();
        ctx.ellipse(0, 25, 17, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Голова
        ctx.beginPath();
        ctx.arc(9, 15, 12, 0, Math.PI * 2);
        ctx.fill();

        // Ушки
        ctx.beginPath();
        ctx.moveTo(-1, 9);
        ctx.lineTo(0, 0);
        ctx.lineTo(8, 6);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(12, 5);
        ctx.lineTo(19, 0);
        ctx.lineTo(20, 12);
        ctx.fill();

        // Лапки
        ctx.fillRect(-12, 29, 8, 7);
        ctx.fillRect(8, 29, 8, 7);

        // Глаза
        ctx.fillStyle = "#ffe49b";

        ctx.beginPath();
        ctx.arc(5, 14, 2.5, 0, Math.PI * 2);
        ctx.arc(15, 14, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Носик
        ctx.fillStyle = "#efa7ba";
        ctx.beginPath();
        ctx.arc(19, 19, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
