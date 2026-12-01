const biomes = [
    { name: "Desert", path: "Biomes/Desert.png" },
    { name: "Mountains", path: "Biomes/Mountains.png" },
    { name: "Shore", path: "Biomes/Shore.png" },
    { name: "WetForest", path: "Biomes/WetForest.png" }
];

const towers = [
    "2013_Transmission_tower_Long_Bennington-cutout.png",
    "2014_Mittelspannung_Endmast_1-cutout.png",
    "2016_Hessen_Ost_Mast_114_Kirberg-cutout.png",
    "2026-03-24_11_35_35_High_voltage_power_line_junction_pylon_along_Denow_Road_in_Lawrence_Township,_Mercer_County,_New_Jersey-cutout.png",
    "Anchor_tower_of_overhead_power_line-cutout.png",
    "Beton-Dreiebenenmast-cutout.png",
    "Beton-Mittelspannungsmast-cutout.png",
    "Ceramic_electric_insulator,_Stargard_Szczeciński,_Poland_-_20070614-cutout.png",
    "Concrete_pylon_in_Spain-cutout.png",
    "Donaumast-Mastkopf-cutout.png",
    "Elbekreuzung2-cutout.png",
    "Electric_power_transmission_-_Ljusdal-cutout.png",
    "Electric_utility_pole_on_piles-cutout.png",
    "Electricity_transmission_tower_-_geograph.org.uk_-_4334892-cutout.png",
    "Guyed_Delta_Transmission_Tower-cutout.png",
    "HVDC_Distance_Pylon-cutout.png",
    "Hybrid_Pylone1-cutout.png",
    "Insulator_string_with_arcing_horns-cutout.png",
    "New_and_old_electricity_pylons-cutout.png",
    "Nord-Süd-Leitung-kreuzt-A6-cutout.png",
    "Obiliq_Kosovo-cutout.png",
    "Portalmast_Erdeborn-cutout.png",
    "Power_line_Irapuato-Guanajato-cutout.png",
    "Pylons_in_the_rape_seed-cutout.png",
    "Shukhov_Tower_photo_by_Vladimir_Tomilov-cutout.png",
    "T-pylons_2-cutout.png",
    "Transmission_tower_lattice_-_geograph.org.uk_-_3411147-cutout.png",
    "Umspannwerk_Dörnigheim_13-cutout.png",
    "Wintrack_pylons_380_kV_Oude_IJsselstreek_NL_2017-cutout.png"
];

const desertRadius = 25;
const pixelCell = 5;
const selectorCell = 7;
const forestMinRadius = 2;
const forestCircleLimit = 31;
const forestGrowthDuration = 5000;
const forestGrowthDenominator = Math.exp(4) - 1;
const shoreGrayscaleDenominator = Math.exp(5) - 1;
const forestBrownColor = [112, 74, 39, 255];
const forestGrayValues = [50, 80, 110, 140, 170, 200];
let biomeImages = [];
let shoreWaterPoints = [];
let shoreSplashPoints = [];
let shoreSplashes = [];
let tangImage;
let grayscaleTangImage;
let towerImage;
let editedTower;
let biomeIndex = 0;
let towerIndex = 0;
let towerLoadId = 0;
let desertLines = [];
let desertPixels = [];
let mountainRocks = [];
let shorePillars = [];
let forestCircles = [];
let wetForestFog = null;
let wetForestFogOffset = 0;

async function setup() {
    pixelDensity(1);
    createCanvas(windowWidth, windowHeight);
    noSmooth();
    const [loadedBiomes, loadedTang, loadedTower] = await Promise.all([
        Promise.all(biomes.map(biome => loadImage(biome.path))),
        loadImage("Tang.png"),
        loadImage(`TransmissionTowerPx/${towers[0]}`)
    ]);
    biomeImages = loadedBiomes;
    tangImage = loadedTang;
    grayscaleTangImage = makeGrayscaleImage(tangImage);
    towerImage = loadedTower;
    shoreWaterPoints = findShoreWaterPoints();
    shoreSplashPoints = findShoreSplashPoints();
    prepareTower();
}

function draw() {
    const dt = Math.min(deltaTime || 16, 50);
    drawBackground();

    if (biomeIndex === 0) {
        updateDesertLines(dt);
        drawDesertLines(false);
    }

    if (towerImage && editedTower) {
        const layout = towerLayout();
        image(editedTower, layout.x, layout.y, layout.width, layout.height);
        if (biomeIndex === 3) {
            drawWetForestFog(dt);
        }
        drawBiomeEffect(dt);
    }

    if (biomeIndex === 0) {
        drawDesertLines(true);
    }

    drawSelectors();
    drawLabels();
}

function updateDesertLines(dt) {
    if (random() < dt / 2500) {
        const red = random(125, 190);
        desertLines.push({
            x: 0,
            y: random(Math.max(0, height - 2)),
            speed: random(2, 5),
            color: [red, random(red * 0.58, red * 0.78), random(red * 0.32, red * 0.5)],
            inFront: random() < 0.5
        });
    }

    for (let i = desertLines.length - 1; i >= 0; i--) {
        desertLines[i].x += desertLines[i].speed * dt / 16;
        if (desertLines[i].x > width) {
            desertLines.splice(i, 1);
        }
    }
}

function drawDesertLines(inFront) {
    push();
    noStroke();
    for (const line of desertLines) {
        if (line.inFront === inFront) {
            fill(...line.color);
            rect(line.x, line.y, 25, 2);
        }
    }
    pop();
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

function mousePressed() {
    const selector = selectorAt(mouseX, mouseY);
    if (selector) {
        if (selector.kind === "biome") {
            changeBiome(selector.direction);
        } else {
            changeTower(selector.direction);
        }
        return false;
    }

    const point = towerPointAt(mouseX, mouseY);
    if (!point || !hasOpaquePixel(editedTower, point.x, point.y)) {
        return false;
    }

    if (biomeIndex === 0) {
        scatterDesertPixels(mouseX, mouseY);
    } else if (biomeIndex === 1) {
        launchMountainRock(mouseX, mouseY);
    } else if (biomeIndex === 2) {
        growShorePillar(mouseX, mouseY);
    } else {
        startForestCircle(mouseX, mouseY);
    }
    return false;
}

function drawBackground() {
    const img = biomeImages[biomeIndex];
    if (!img || !img.width || !img.height) {
        return;
    }
    const scale = Math.max(width / img.width, height / img.height);
    const sourceWidth = width / scale;
    const sourceHeight = height / scale;
    image(
        img,
        0,
        0,
        width,
        height,
        (img.width - sourceWidth) / 2,
        (img.height - sourceHeight) / 2,
        sourceWidth,
        sourceHeight
    );
}

function drawSelectors() {
    drawPixelArrow(34, height / 2, -1);
    drawPixelArrow(82, height / 2, 1);
    drawPixelArrow(width - 82, height / 2, -1);
    drawPixelArrow(width - 34, height / 2, 1);
}

function drawPixelArrow(cx, cy, direction) {
    const cell = selectorCell;
    const outline = direction < 0
        ? [[1.5, -2.5], [2.5, -2.5], [2.5, 2.5], [1.5, 2.5], [1.5, 1.5],
            [0.5, 1.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5], [0.5, -0.5],
            [0.5, -1.5], [1.5, -1.5]]
        : [[-1.5, -2.5], [-2.5, -2.5], [-2.5, 2.5], [-1.5, 2.5], [-1.5, 1.5],
            [-0.5, 1.5], [-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5],
            [-0.5, -1.5], [-1.5, -1.5]];

    fill(34, 34, 32, 220);
    stroke(255);
    strokeWeight(2);
    beginShape();
    outline.forEach(([x, y]) => vertex(cx + x * cell, cy + y * cell));
    endShape(CLOSE);
}

function drawLabels() {
    textFont("Windypix Regular");
    textStyle(NORMAL);
    fill(34, 34, 32);
    stroke(255);
    textAlign(RIGHT, TOP);
    textSize(36);
    strokeWeight(3);
    const titleX = width - 15 - textWidth("Pylomania");
    textAlign(LEFT, TOP);
    text("P", titleX + 2, 15);
    text("ylomania", titleX + textWidth("Py") - textWidth("y"), 15);

    push();
    textAlign(RIGHT, TOP);
    textSize(14);
    noStroke();
    fill(34, 34, 32);
    text("Click  on  the pylons!", width - 15, 55);
    pop();

    textAlign(CENTER, TOP);
    textSize(18);
    strokeWeight(2);
    const labelY = height / 2 + selectorCell * 2.5 + 9;
    const hoverPhase = (millis() % 3200) / 3200;
    const descending = hoverPhase < 0.5;
    const progress = descending ? hoverPhase * 2 : (hoverPhase - 0.5) * 2;
    const startExponent = descending ? 1.5 : 3;
    const endExponent = descending ? 3 : 1.5;
    const easedProgress =
        Math.pow(progress, startExponent) /
        (Math.pow(progress, startExponent) + Math.pow(1 - progress, endExponent));
    const hoverOffset = descending
        ? -15 + 15 * easedProgress
        : -15 * easedProgress;
    const animatedLabelY = labelY + hoverOffset;
    text("Biome", 58, animatedLabelY);
    const pylonX = width - 58 - textWidth("Pylon") / 2;
    textAlign(LEFT, TOP);
    text("P", pylonX + 2, animatedLabelY);
    text("ylon", pylonX + textWidth("Py") - textWidth("y"), animatedLabelY);
}

function selectorAt(x, y) {
    const centers = [
        { x: 34, kind: "biome", direction: -1 },
        { x: 82, kind: "biome", direction: 1 },
        { x: width - 82, kind: "tower", direction: -1 },
        { x: width - 34, kind: "tower", direction: 1 }
    ];
    return centers.find(point =>
        Math.abs(x - point.x) <= selectorCell * 3 &&
        Math.abs(y - height / 2) <= selectorCell * 3
    );
}

function changeBiome(direction) {
    biomeIndex = (biomeIndex + direction + biomes.length) % biomes.length;
    resetEffects();
}

function changeTower(direction) {
    towerIndex = (towerIndex + direction + towers.length) % towers.length;
    const loadId = ++towerLoadId;
    towerImage = null;
    editedTower = null;
    resetEffects();
    loadImage(
        `TransmissionTowerPx/${towers[towerIndex]}`,
        img => {
            if (loadId === towerLoadId) {
                towerImage = img;
                prepareTower();
            }
        },
        error => console.error("Could not load tower:", towers[towerIndex], error)
    );
}

function prepareTower() {
    if (!towerImage) {
        return;
    }
    towerImage.loadPixels();
    editedTower = towerImage.get();
    editedTower.loadPixels();
}

function resetEffects() {
    mountainRocks.forEach(rock => rock.sprite.remove());
    forestCircles.forEach(circle => {
        if (circle.sprite) {
            circle.sprite.remove();
        }
    });
    desertPixels = [];
    desertLines = [];
    mountainRocks = [];
    shorePillars = [];
    shoreSplashes = [];
    forestCircles = [];
    wetForestFogOffset = 0;
    if (towerImage) {
        prepareTower();
    }
}

function towerLayout() {
    const scale = Math.min(
        width * 0.72 / towerImage.width,
        height * 0.84 / towerImage.height
    );
    const drawWidth = towerImage.width * scale;
    const drawHeight = towerImage.height * scale;
    return {
        x: (width - drawWidth) / 2,
        y: (height - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
        scale
    };
}

function towerPointAt(x, y) {
    if (!towerImage || !editedTower) {
        return null;
    }
    const layout = towerLayout();
    if (x < layout.x || y < layout.y ||
        x >= layout.x + layout.width || y >= layout.y + layout.height) {
        return null;
    }
    return {
        x: Math.floor((x - layout.x) / layout.scale),
        y: Math.floor((y - layout.y) / layout.scale)
    };
}

function hasOpaquePixel(img, x, y) {
    if (x < 0 || y < 0 || x >= img.width || y >= img.height) {
        return false;
    }
    return img.pixels[(Math.floor(y) * img.width + Math.floor(x)) * 4 + 3] > 16;
}

function hasOpaqueInCell(pixels, imageWidth, x, y, cellWidth, cellHeight) {
    for (let py = y; py < y + cellHeight; py++) {
        for (let px = x; px < x + cellWidth; px++) {
            if (pixels[(py * imageWidth + px) * 4 + 3] > 16) {
                return true;
            }
        }
    }
    return false;
}

function clearCell(pixels, imageWidth, x, y, cellWidth, cellHeight) {
    for (let py = y; py < y + cellHeight; py++) {
        for (let px = x; px < x + cellWidth; px++) {
            const offset = (py * imageWidth + px) * 4;
            pixels[offset] = 0;
            pixels[offset + 1] = 0;
            pixels[offset + 2] = 0;
            pixels[offset + 3] = 0;
        }
    }
}

function copyImageRegion(img, x, y, regionWidth, regionHeight) {
    const fragment = createImage(regionWidth, regionHeight);
    fragment.loadPixels();
    for (let row = 0; row < regionHeight; row++) {
        for (let column = 0; column < regionWidth; column++) {
            const sourceOffset = ((y + row) * img.width + x + column) * 4;
            const targetOffset = (row * regionWidth + column) * 4;
            fragment.pixels[targetOffset] = img.pixels[sourceOffset];
            fragment.pixels[targetOffset + 1] = img.pixels[sourceOffset + 1];
            fragment.pixels[targetOffset + 2] = img.pixels[sourceOffset + 2];
            fragment.pixels[targetOffset + 3] = img.pixels[sourceOffset + 3];
        }
    }
    fragment.updatePixels();
    return fragment;
}

function scatterDesertPixels(screenX, screenY) {
    const layout = towerLayout();
    const point = towerPointAt(screenX, screenY);
    const radius = desertRadius / layout.scale;
    const cell = Math.max(1, Math.round(pixelCell / layout.scale));
    const minX = Math.max(0, Math.floor((point.x - radius) / cell) * cell);
    const minY = Math.max(0, Math.floor((point.y - radius) / cell) * cell);
    const maxX = Math.min(editedTower.width, point.x + radius);
    const maxY = Math.min(editedTower.height, point.y + radius);
    const pixels = editedTower.pixels;

    for (let y = minY; y < maxY; y += cell) {
        for (let x = minX; x < maxX; x += cell) {
            const cellWidth = Math.min(cell, editedTower.width - x);
            const cellHeight = Math.min(cell, editedTower.height - y);
            const centerX = x + cellWidth / 2;
            const centerY = y + cellHeight / 2;
            const dx = (centerX - point.x) * layout.scale;
            const dy = (centerY - point.y) * layout.scale;
            if (dx * dx + dy * dy > desertRadius * desertRadius ||
                !hasOpaqueInCell(pixels, editedTower.width, x, y, cellWidth, cellHeight)) {
                continue;
            }

            const fragment = copyImageRegion(editedTower, x, y, cellWidth, cellHeight);
            clearCell(pixels, editedTower.width, x, y, cellWidth, cellHeight);
            const angle = Math.atan2(dy, dx);
            const speed = random(0.7, 2.8);
            for (let copy = 0; copy < 2; copy++) {
                desertPixels.push({
                    fragment,
                    x: layout.x + x * layout.scale + random(-1, 1),
                    y: layout.y + y * layout.scale + random(-1, 1),
                    width: cellWidth * layout.scale,
                    height: cellHeight * layout.scale,
                    vx: Math.cos(angle) * speed + random(-0.4, 0.4),
                    vy: Math.sin(angle) * speed + random(-0.4, 0.4),
                    age: 0,
                    attached: false,
                    contactResolved: false
                });
            }
        }
    }
    editedTower.updatePixels();
}

function drawDesert(dt) {
    const layout = towerLayout();
    for (let i = desertPixels.length - 1; i >= 0; i--) {
        const pixel = desertPixels[i];
        if (!pixel.attached) {
            pixel.age += dt;
            if (pixel.age < 500) {
                pixel.x += pixel.vx * dt / 16;
                pixel.y += pixel.vy * dt / 16;
                pixel.vx *= 0.96;
                pixel.vy *= 0.96;
                pixel.y += Math.sin(pixel.age / 75) * 0.18;
            } else {
                const previousX = pixel.x;
                const movement = 4 * dt / 16;
                pixel.x += movement;
                if (stopDesertPixelAtTower(pixel, layout, previousX, pixel.width + movement)) {
                    pixel.attached = true;
                    pixel.contactResolved = true;
                }
                if (pixel.x > width) {
                    pixel.x = -pixel.width;
                }
            }
        } else if (!pixel.contactResolved) {
            stopDesertPixelAtTower(pixel, layout, pixel.x, pixel.width);
            pixel.contactResolved = true;
        }
        image(pixel.fragment, pixel.x, pixel.y, pixel.width, pixel.height);
    }
}

function stopDesertPixelAtTower(pixel, layout, sweepX, sweepWidth) {
    let impactX = firstOpaqueTowerX(sweepX, pixel.y, sweepWidth, pixel.height, layout);
    if (impactX === null) {
        return false;
    }

    pixel.x = impactX - pixel.width;
    impactX = firstOpaqueTowerX(pixel.x, pixel.y, pixel.width, pixel.height, layout);
    while (impactX !== null) {
        pixel.x = impactX - pixel.width;
        impactX = firstOpaqueTowerX(pixel.x, pixel.y, pixel.width, pixel.height, layout);
    }
    return true;
}

function firstOpaqueTowerX(x, y, rectWidth, rectHeight, layout) {
    const firstX = Math.max(0, Math.floor((x - layout.x) / layout.scale));
    const lastX = Math.min(
        editedTower.width - 1,
        Math.floor((x + rectWidth - layout.x) / layout.scale - 1e-6)
    );
    const firstY = Math.max(0, Math.floor((y - layout.y) / layout.scale));
    const lastY = Math.min(
        editedTower.height - 1,
        Math.floor((y + rectHeight - layout.y) / layout.scale - 1e-6)
    );
    if (firstX > lastX || firstY > lastY) {
        return null;
    }

    for (let sourceX = firstX; sourceX <= lastX; sourceX++) {
        for (let sourceY = firstY; sourceY <= lastY; sourceY++) {
            const alpha = editedTower.pixels[(sourceY * editedTower.width + sourceX) * 4 + 3];
            if (alpha > 16) {
                return layout.x + sourceX * layout.scale;
            }
        }
    }
    return null;
}

function launchMountainRock(targetX, targetY) {
    const radius = random(10, 100);
    const fromRight = random() < 0.5;
    const startX = fromRight ? width + radius : -radius;
    const startY = random(height * 0.12, height * 0.78);
    mountainRocks.push({
        x: startX,
        y: startY,
        startX,
        startY,
        targetX,
        targetY,
        fromRight,
        radius,
        elapsed: 0,
        duration: random(650, 1250),
        arc: random(height * 0.08, height * 0.2),
        falling: false,
        absorbing: false,
        velocityY: 0,
        sprite: pixelCircleSprite(radius, [112, 112, 112, 255], 6)
    });
}

function drawMountains(dt) {
    const target = mountainAbsorbTarget();
    for (let i = mountainRocks.length - 1; i >= 0; i--) {
        const rock = mountainRocks[i];
        if (!rock.falling) {
            rock.elapsed += dt;
            const progress = Math.min(rock.elapsed / rock.duration, 1);
            rock.x = lerp(rock.startX, rock.targetX, progress);
            rock.y = lerp(rock.startY, rock.targetY, progress) -
                Math.sin(progress * Math.PI) * rock.arc;
            if (progress === 1) {
                pushTowerPixels(rock.targetX, rock.targetY, rock.radius, rock.fromRight);
                rock.falling = true;
                rock.velocityY = 1.5;
            }
        } else if (!rock.absorbing) {
            if (rock.y < height - rock.radius) {
                rock.velocityY += 0.3 * dt / 16;
                rock.y = Math.min(height - rock.radius, rock.y + rock.velocityY * dt / 16);
            } else {
                rock.y = height - rock.radius;
                rock.absorbing = true;
                rock.absorbElapsed = 0;
                rock.absorbDuration = 1500;
                rock.absorbStartX = rock.x;
                rock.absorbStartY = rock.y;
                rock.rotation = 0;
            }
        }

        if (rock.absorbing) {
            rock.absorbElapsed += dt;
            const progress = Math.min(rock.absorbElapsed / rock.absorbDuration, 1);
            const shrink = (Math.pow(2, 10 * progress) - 1) / 1023;
            rock.x = lerp(rock.absorbStartX, target.x, progress);
            rock.y = lerp(rock.absorbStartY, target.y, progress);
            rock.rotation = progress * TWO_PI * 2;
            if (progress === 1) {
                rock.sprite.remove();
                mountainRocks.splice(i, 1);
                continue;
            }
            const radius = rock.radius * (1 - shrink);
            push();
            translate(rock.x, rock.y);
            rotate(rock.rotation);
            image(rock.sprite, -radius, -radius, radius * 2, radius * 2);
            pop();
        } else {
            image(
                rock.sprite,
                rock.x - rock.sprite.width / 2,
                rock.y - rock.sprite.height / 2
            );
        }
    }
}

function mountainAbsorbTarget() {
    const img = biomeImages[biomeIndex];
    const scale = Math.max(width / img.width, height / img.height);
    const sourceLeft = (img.width - width / scale) / 2;
    const sourceTop = (img.height - height / scale) / 2;
    return {
        x: (img.width * 0.5 - sourceLeft) * scale,
        y: (img.height * 0.82 - sourceTop) * scale
    };
}

function pushTowerPixels(screenX, screenY, radius, fromRight) {
    const layout = towerLayout();
    const center = towerPointAt(screenX, screenY);
    const radiusSource = radius / layout.scale;
    const cell = Math.max(1, Math.round(pixelCell / layout.scale));
    const minX = Math.max(0, Math.floor((center.x - radiusSource) / cell) * cell);
    const minY = Math.max(0, Math.floor((center.y - radiusSource) / cell) * cell);
    const maxX = Math.min(editedTower.width, center.x + radiusSource);
    const maxY = Math.min(editedTower.height, center.y + radiusSource);
    const source = editedTower.pixels.slice();
    const pixels = editedTower.pixels;
    const moves = [];
    const towerCenterY = editedTower.height / 2;

    for (let y = minY; y < maxY; y += cell) {
        for (let x = minX; x < maxX; x += cell) {
            const cellWidth = Math.min(cell, editedTower.width - x);
            const cellHeight = Math.min(cell, editedTower.height - y);
            const cx = x + cellWidth / 2;
            const cy = y + cellHeight / 2;
            const dx = cx - center.x;
            const dy = cy - center.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance > radiusSource ||
                !hasOpaqueInCell(source, editedTower.width, x, y, cellWidth, cellHeight)) {
                continue;
            }

            const inwardY = towerCenterY - cy;
            const inwardLength = Math.sqrt(inwardY * inwardY) || 1;
            const strength = radiusSource * 0.45 * (1 - distance / radiusSource);
            const horizontalDirection = fromRight ? -1 : 1;
            const moveX = Math.round((x + horizontalDirection * strength) / cell) * cell;
            const moveY = Math.round((y + inwardY / inwardLength * strength * 0.4) / cell) * cell;
            moves.push({ x, y, width: cellWidth, height: cellHeight, moveX, moveY });
        }
    }

    for (const move of moves) {
        clearCell(pixels, editedTower.width, move.x, move.y, move.width, move.height);
    }
    for (const move of moves) {
        for (let y = 0; y < move.height; y++) {
            for (let x = 0; x < move.width; x++) {
                const sourceOffset = ((move.y + y) * editedTower.width + move.x + x) * 4;
                const targetX = move.moveX + x;
                const targetY = move.moveY + y;
                if (targetX < 0 || targetY < 0 ||
                    targetX >= editedTower.width || targetY >= editedTower.height) {
                    continue;
                }
                const targetOffset = (targetY * editedTower.width + targetX) * 4;
                pixels[targetOffset] = source[sourceOffset];
                pixels[targetOffset + 1] = source[sourceOffset + 1];
                pixels[targetOffset + 2] = source[sourceOffset + 2];
                pixels[targetOffset + 3] = source[sourceOffset + 3];
            }
        }
    }
    editedTower.updatePixels();
}

function growShorePillar(targetX, targetY) {
    const base = randomShoreWaterPoint();
    shorePillars.push({
        baseX: base.x,
        baseY: base.y,
        targetX,
        targetY,
        progress: 0,
        grayscaleProgress: 0,
        duration: random(350, 650),
        width: random(16, 30)
    });
}

function findShoreWaterPoints() {
    const img = biomeImages[2];
    img.loadPixels();
    const points = [];
    const step = Math.max(2, Math.floor(Math.min(img.width, img.height) / 100));
    for (let y = Math.floor(img.height * 0.5); y < img.height; y += step) {
        for (let x = 0; x < img.width; x += step) {
            const offset = (y * img.width + x) * 4;
            const red = img.pixels[offset];
            const green = img.pixels[offset + 1];
            const blue = img.pixels[offset + 2];
            const brightness = (red + green + blue) / 3;
            const saturation = Math.max(red, green, blue) - Math.min(red, green, blue);
            if (brightness > 120 && saturation < 30) {
                points.push({ x, y });
            }
        }
    }
    return points;
}

function findShoreSplashPoints() {
    const img = biomeImages[2];
    img.loadPixels();
    const points = [];
    const step = Math.max(2, Math.floor(Math.min(img.width, img.height) / 120));
    const isLightWater = (x, y) => {
        const offset = (y * img.width + x) * 4;
        const red = img.pixels[offset];
        const green = img.pixels[offset + 1];
        const blue = img.pixels[offset + 2];
        return (red + green + blue) / 3 > 150 &&
            green >= red * 0.88 && blue >= red * 0.88;
    };
    const isBrownStone = (x, y) => {
        const offset = (y * img.width + x) * 4;
        const red = img.pixels[offset];
        const green = img.pixels[offset + 1];
        const blue = img.pixels[offset + 2];
        return red > 75 && red > green * 1.08 && green > blue * 1.05;
    };

    for (let y = step; y < img.height - step; y += step) {
        for (let x = step; x < img.width - step; x += step) {
            if (!isLightWater(x, y)) {
                continue;
            }
            if (isBrownStone(x - step, y) || isBrownStone(x + step, y) ||
                isBrownStone(x, y - step) || isBrownStone(x, y + step)) {
                points.push({ x: x + step / 2, y: y + step / 2 });
            }
        }
    }
    return points;
}

function randomShoreWaterPoint() {
    const img = biomeImages[2];
    const scale = Math.max(width / img.width, height / img.height);
    const sourceLeft = (img.width - width / scale) / 2;
    const sourceTop = (img.height - height / scale) / 2;
    const sourceRight = sourceLeft + width / scale;
    const sourceBottom = sourceTop + height / scale;
    if (shoreWaterPoints.length === 0) {
        return { x: width * 0.35, y: height * 0.75 };
    }
    for (let attempt = 0; attempt < 30; attempt++) {
        const point = random(shoreWaterPoints);
        if (point.x >= sourceLeft && point.x <= sourceRight &&
            point.y >= sourceTop && point.y <= sourceBottom) {
            return {
                x: (point.x - sourceLeft) * scale,
                y: (point.y - sourceTop) * scale
            };
        }
    }
    for (const point of shoreWaterPoints) {
        if (point.x >= sourceLeft && point.x <= sourceRight &&
            point.y >= sourceTop && point.y <= sourceBottom) {
            return {
                x: (point.x - sourceLeft) * scale,
                y: (point.y - sourceTop) * scale
            };
        }
    }
    return {
        x: width * 0.35,
        y: height * 0.75
    };
}

function drawShore(dt) {
    for (const pillar of shorePillars) {
        pillar.progress = Math.min(1, pillar.progress + dt / pillar.duration);
        if (pillar.progress >= 1) {
            pillar.grayscaleProgress = Math.min(1, pillar.grayscaleProgress + dt / 4000);
        }
        const length = dist(pillar.baseX, pillar.baseY, pillar.targetX, pillar.targetY) *
            (1 - Math.pow(1 - pillar.progress, 3));
        const grayscaleProgress = (
            Math.exp(5 * pillar.grayscaleProgress) - 1
        ) / shoreGrayscaleDenominator;
        const grayscaleLength = length * grayscaleProgress;
        const angle = Math.atan2(
            pillar.targetY - pillar.baseY,
            pillar.targetX - pillar.baseX
        ) + Math.PI / 2;
        push();
        translate(pillar.baseX, pillar.baseY);
        rotate(angle);
        image(tangImage, -pillar.width / 2, -length, pillar.width, length);
        if (grayscaleLength > 0) {
            drawingContext.save();
            drawingContext.beginPath();
            drawingContext.rect(-pillar.width / 2, -length, pillar.width, grayscaleLength);
            drawingContext.clip();
            image(grayscaleTangImage, -pillar.width / 2, -length, pillar.width, length);
            drawingContext.restore();
        }
        pop();
    }
    drawShoreSplashes(dt);
}

function drawShoreSplashes(dt) {
    if (shoreSplashPoints.length && random() < dt / 1000) {
        const img = biomeImages[2];
        const scale = Math.max(width / img.width, height / img.height);
        const sourceWidth = width / scale;
        const sourceHeight = height / scale;
        const sourceLeft = (img.width - sourceWidth) / 2;
        const sourceTop = (img.height - sourceHeight) / 2;
        const sourceRight = sourceLeft + sourceWidth;
        const sourceBottom = sourceTop + sourceHeight;
        for (let attempt = 0; attempt < 30; attempt++) {
            const point = random(shoreSplashPoints);
            if (point.x >= sourceLeft && point.x <= sourceRight &&
                point.y >= sourceTop && point.y <= sourceBottom) {
                const x = (point.x - sourceLeft) * scale;
                const y = (point.y - sourceTop) * scale;
                if (y < height / 2) {
                    continue;
                }
                const count = Math.floor(random(5, 9));
                for (let i = 0; i < count; i++) {
                    shoreSplashes.push({
                        x: x + random(-8, 8),
                        y: Math.max(height / 2, y + random(-6, 4)),
                        size: Math.max(8, Math.round(scale * 6)),
                        vx: random(-0.6, 0.6),
                        vy: random(-1.8, -0.6),
                        age: 0,
                        duration: random(250, 450)
                    });
                }
                break;
            }
        }
    }

    push();
    noStroke();
    for (let i = shoreSplashes.length - 1; i >= 0; i--) {
        const splash = shoreSplashes[i];
        splash.age += dt;
        if (splash.age >= splash.duration) {
            shoreSplashes.splice(i, 1);
            continue;
        }
        splash.x += splash.vx * dt / 16;
        splash.y = Math.max(height / 2, splash.y + splash.vy * dt / 16);
        fill(220, 225, 225, 255 * (1 - splash.age / splash.duration));
        rect(splash.x, splash.y, splash.size, splash.size);
    }
    pop();
}

function randomForestGray() {
    const shade = random(forestGrayValues);
    return [shade, shade, shade, 255];
}

function startForestCircle(x, y) {
    const group = { count: 1 };
    forestCircles.push({
        x,
        y,
        age: 0,
        maxRadius: random(7, 12),
        group,
        targetColor: randomForestGray(),
        spawned: false,
        sprite: null,
        spriteSize: 0
    });
}

function drawWetForest(dt) {
    const newCircles = [];
    for (const circle of forestCircles) {
        circle.age = Math.min(forestGrowthDuration, circle.age + dt);
        const linearProgress = circle.age / forestGrowthDuration;
        const progress = (Math.exp(4 * linearProgress) - 1) / forestGrowthDenominator;
        const radius = forestMinRadius + (circle.maxRadius - forestMinRadius) * progress;
        const isFullSize = circle.age >= forestGrowthDuration;
        const shade = isFullSize ? circle.targetColor : forestBrownColor;
        const rasterRadius = Math.round(radius);
        if (rasterRadius !== circle.spriteSize ||
            isFullSize !== circle.spriteFullSize || !circle.sprite) {
            if (circle.sprite) {
                circle.sprite.remove();
            }
            circle.sprite = pixelCircleSprite(rasterRadius, shade, 3);
            circle.spriteSize = rasterRadius;
            circle.spriteFullSize = isFullSize;
        }
        image(
            circle.sprite,
            circle.x - circle.sprite.width / 2,
            circle.y - circle.sprite.height / 2
        );

        if (circle.age >= forestGrowthDuration && !circle.spawned) {
            circle.spawned = true;
            if (circle.group.count + 2 <= forestCircleLimit) {
                circle.group.count += 2;
                for (let i = 0; i < 2; i++) {
                    let awayAngle = random(TWO_PI);
                    let closestDistance = Infinity;
                    const existingCount = forestCircles.length + newCircles.length;
                    for (let otherIndex = 0; otherIndex < existingCount; otherIndex++) {
                        const other = otherIndex < forestCircles.length
                            ? forestCircles[otherIndex]
                            : newCircles[otherIndex - forestCircles.length];
                        if (other === circle) {
                            continue;
                        }
                        const dx = circle.x - other.x;
                        const dy = circle.y - other.y;
                        const distanceSquared = dx * dx + dy * dy;
                        if (distanceSquared < closestDistance) {
                            closestDistance = distanceSquared;
                            awayAngle = Math.atan2(circle.y - other.y, circle.x - other.x);
                        }
                    }
                    const angle = awayAngle + random(-HALF_PI, HALF_PI);
                    newCircles.push({
                        x: circle.x + Math.cos(angle) * circle.maxRadius,
                        y: circle.y + Math.sin(angle) * circle.maxRadius,
                        age: 0,
                        maxRadius: random(7, 12),
                        group: circle.group,
                        targetColor: randomForestGray(),
                        spawned: false,
                        sprite: null,
                        spriteSize: 0
                    });
                }
            }
        }
    }
    forestCircles.push(...newCircles);
}

function drawWetForestFog(dt) {
    const fogHeight = Math.max(1, Math.ceil(height / 5));
    const topPadding = 8;
    const textureHeight = fogHeight + topPadding;
    const tileWidth = 512;
    if (!wetForestFog || wetForestFog.height !== textureHeight) {
        if (wetForestFog) {
            wetForestFog.remove();
        }
        wetForestFog = createGraphics(tileWidth, textureHeight);
        wetForestFog.noSmooth();
        wetForestFog.noStroke();
        const cell = 8;
        const edgeShades = [];
        for (let x = 0; x < tileWidth; x += cell) {
            const wave = Math.round(Math.sin(x / (tileWidth - cell) * TWO_PI) * 6);
            const top = topPadding + wave;
            const isEdge = x === 0 || x + cell >= tileWidth;
            for (let y = top; y < textureHeight; y += cell) {
                const row = Math.floor(y / cell);
                let shade;
                if (x === 0) {
                    shade = random(220, 256);
                    edgeShades[row] = shade;
                } else if (isEdge) {
                    shade = edgeShades[row];
                } else {
                    shade = random(220, 256);
                }
                wetForestFog.fill(shade, shade, shade, 51);
                wetForestFog.rect(x, y, cell, cell);
            }
        }
    }

    wetForestFogOffset = (wetForestFogOffset + dt * 0.004) % tileWidth;
    const fogY = height - textureHeight;
    for (let x = wetForestFogOffset - tileWidth; x < width; x += tileWidth) {
        image(wetForestFog, x, fogY);
    }
}

function makeGrayscaleImage(img) {
    img.loadPixels();
    const grayscale = createImage(img.width, img.height);
    grayscale.loadPixels();
    for (let i = 0; i < img.pixels.length; i += 4) {
        const shade = (img.pixels[i] + img.pixels[i + 1] + img.pixels[i + 2]) / 3;
        grayscale.pixels[i] = shade;
        grayscale.pixels[i + 1] = shade;
        grayscale.pixels[i + 2] = shade;
        grayscale.pixels[i + 3] = img.pixels[i + 3];
    }
    grayscale.updatePixels();
    return grayscale;
}

function pixelCircleSprite(radius, shade, cell) {
    const diameter = Math.ceil(radius * 2 / cell) * cell;
    const sprite = createGraphics(diameter, diameter);
    sprite.noSmooth();
    sprite.clear();
    sprite.noStroke();
    sprite.fill(...shade);
    const center = diameter / 2;
    for (let y = 0; y < diameter; y += cell) {
        for (let x = 0; x < diameter; x += cell) {
            const dx = x + cell / 2 - center;
            const dy = y + cell / 2 - center;
            if (dx * dx + dy * dy <= radius * radius) {
                sprite.rect(x, y, cell, cell);
            }
        }
    }
    return sprite;
}

function drawBiomeEffect(dt) {
    if (biomeIndex === 0) {
        drawDesert(dt);
    } else if (biomeIndex === 1) {
        drawMountains(dt);
    } else if (biomeIndex === 2) {
        drawShore(dt);
    } else {
        drawWetForest(dt);
    }
}
