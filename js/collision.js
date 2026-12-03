
export function intersects(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

export function moveAndCollide(player, platforms, dt) {
    // Горизонтальное движение
    const previousX = player.x;
    player.x += player.vx * dt;

    for (const platform of platforms) {
        if (!intersects(player, platform)) continue;

        if (
            player.vx > 0 &&
            previousX + player.width <= platform.x
        ) {
            player.x = platform.x - player.width;
            player.vx = 0;
        } else if (
            player.vx < 0 &&
            previousX >= platform.x + platform.width
        ) {
            player.x = platform.x + platform.width;
            player.vx = 0;
        }
    }

    // Вертикальное движение
    const previousY = player.y;
    player.y += player.vy * dt;
    player.grounded = false;

    for (const platform of platforms) {
        const horizontalOverlap =
            player.x < platform.x + platform.width &&
            player.x + player.width > platform.x;

        if (!horizontalOverlap) continue;

        // Приземление сверху
        if (
            player.vy >= 0 &&
            previousY + player.height <= platform.y &&
            player.y + player.height >= platform.y
        ) {
            player.y = platform.y - player.height;
            player.vy = 0;
            player.grounded = true;
        }

        // Столкновение снизу
        else if (
            player.vy < 0 &&
            previousY >= platform.y + platform.height &&
            player.y <= platform.y + platform.height
        ) {
            player.y = platform.y + platform.height;
            player.vy = 0;
        }
    }
}
