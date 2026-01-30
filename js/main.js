import { Car } from './Car.js';
import { CarDatabase } from './CarConfig.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- GAME STATE ---
let car = null;
let gameActive = false;
let camera = { x: 0, y: 0 };

// --- INPUTS ---
const keys = {};
window.addEventListener('keydown', e => keys[e.key] = true);
window.addEventListener('keyup', e => keys[e.key] = false);

// --- CONFIGURATION ---
const ZOOM = 1.0;           // Zoom out a bit to see the track better
const CAMERA_SMOOTH = 0.08; 
const LOOK_AHEAD = 0.4;     

// --- THE FIX: Make selectCar global ---
window.selectCar = function(carId) {
    console.log("Selecting car:", carId);
    const config = CarDatabase[carId];
    
    // Start at the starting line (0, 0)
    car = new Car(0, 0, config);
    
    // Hide Menu, Start Game
    const menu = document.getElementById('menu-screen');
    if (menu) menu.style.display = 'none';
    
    gameActive = true;
    lastTime = performance.now();
    requestAnimationFrame(loop);
};

// --- TRACK DEFINITION (Simple Loop) ---
// These points define the center of the road
const trackPoints = [
    {x: 0, y: 0},       // Start
    {x: 2000, y: 0},    // Long straight
    {x: 2500, y: 500},  // Turn 1
    {x: 2500, y: 1500}, // Short Straight
    {x: 1500, y: 2500}, // Big Curve
    {x: -1000, y: 2500},// Back straight
    {x: -1500, y: 1500},// Turn 3
    {x: -1500, y: 500}, // Turn 4
    {x: -500, y: 0},    // Final Turn
    {x: 0, y: 0}        // Finish Line
];

// --- GRAPHICS CACHE (Grass) ---
const grassCanvas = document.createElement('canvas');
grassCanvas.width = 512;
grassCanvas.height = 512;
const gCtx = grassCanvas.getContext('2d');
// Generate Grass Texture
gCtx.fillStyle = '#1e3c0e'; // Dark Green Base
gCtx.fillRect(0,0,512,512);
gCtx.fillStyle = '#264a12'; // Lighter blades
for(let i=0; i<2000; i++) {
    const x = Math.random()*512;
    const y = Math.random()*512;
    gCtx.fillRect(x,y, 2, 2);
}

// --- MAIN LOOP ---
let lastTime = 0;

function lerp(start, end, t) { return start + (end - start) * t; }

function loop(timestamp) {
    if (!gameActive || !car) return; // Stop if not started

    const dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    if (dt > 0.1) { requestAnimationFrame(loop); return; }

    // 1. Physics
    car.throttle = keys['ArrowUp'] ? 1 : 0;
    car.brake = keys['ArrowDown'] ? 1 : 0;
    car.steer = (keys['ArrowRight'] ? 1 : 0) - (keys['ArrowLeft'] ? 1 : 0);
    car.update(dt);

    // 2. Camera Logic
    const targetX = car.pos.x + (car.vel.x * LOOK_AHEAD);
    const targetY = car.pos.y + (car.vel.y * LOOK_AHEAD);
    
    if (Math.hypot(targetX - camera.x, targetY - camera.y) > 2000) {
        camera.x = targetX; camera.y = targetY;
    } else {
        camera.x = lerp(camera.x, targetX, CAMERA_SMOOTH);
        camera.y = lerp(camera.y, targetY, CAMERA_SMOOTH);
    }

    // --- RENDER START ---
    
    // Clear Screen
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    
    // Apply Camera
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-camera.x, -camera.y);

    // 3. Draw Ground (Grass)
    drawGrass(ctx, camera);

    // 4. Draw The Road
    drawTrack(ctx);

    // 5. Draw Car
    drawCar(ctx, car);

    ctx.restore();

    // 6. UI
    drawUI(ctx, car);

    requestAnimationFrame(loop);
}

function drawGrass(ctx, cam) {
    const tileSize = 512;
    // Calculate visible area to tile grass
    const width = (canvas.width / ZOOM);
    const height = (canvas.height / ZOOM);
    const startX = Math.floor((cam.x - width) / tileSize) * tileSize;
    const endX = cam.x + width;
    const startY = Math.floor((cam.y - height) / tileSize) * tileSize;
    const endY = cam.y + height;

    for(let x = startX; x <= endX; x += tileSize) {
        for(let y = startY; y <= endY; y += tileSize) {
            ctx.drawImage(grassCanvas, x, y);
        }
    }
}

function drawTrack(ctx) {
    // Road styling
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. The Asphalt (Grey)
    ctx.beginPath();
    ctx.strokeStyle = '#333'; 
    ctx.lineWidth = 300; // Wide road (300 pixels = ~25 meters)
    
    ctx.moveTo(trackPoints[0].x, trackPoints[0].y);
    for(let i=1; i<trackPoints.length; i++) {
        ctx.lineTo(trackPoints[i].x, trackPoints[i].y);
    }
    ctx.closePath(); // Connect end to start
    ctx.stroke();

    // 2. The Center Line (Dashed White)
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 4;
    ctx.setLineDash([40, 40]); // Dashed line
    
    ctx.moveTo(trackPoints[0].x, trackPoints[0].y);
    for(let i=1; i<trackPoints.length; i++) {
        ctx.lineTo(trackPoints[i].x, trackPoints[i].y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]); // Reset dash

    // 3. Start/Finish Line
    ctx.save();
    ctx.translate(0, 0); // Start point
    ctx.fillStyle = '#fff';
    // Checkerboard pattern start line
    ctx.fillRect(-20, -150, 40, 300); 
    ctx.restore();
}

function drawCar(ctx, car) {
    ctx.save();
    ctx.translate(car.pos.x, car.pos.y);
    ctx.rotate(car.heading);
    
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-20, -10, 44, 24);
    // Body
    ctx.fillStyle = '#e74c3c'; 
    ctx.fillRect(-22, -10, 44, 20);
    // Roof
    ctx.fillStyle = '#111';
    ctx.fillRect(-8, -8, 16, 16);
    // Lights
    ctx.fillStyle = '#ffeb3b';
    ctx.fillRect(20, -9, 4, 6);
    ctx.fillRect(20, 3, 4, 6);
    // Brake Lights
    ctx.fillStyle = car.brake ? '#ff0000' : '#550000';
    ctx.fillRect(-22, -9, 2, 6);
    ctx.fillRect(-22, 3, 2, 6);

    ctx.restore();
}

function drawUI(ctx, car) {
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(10, 10, 200, 100);
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 200, 100);

    ctx.fillStyle = '#e74c3c';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText("DOWNFORCE", 20, 32);

    ctx.fillStyle = '#fff';
    ctx.font = '14px monospace';
    
    const realSpeedKmh = car.getSpeed() * 3.6;
    
    // --- SPEED ADJUSTMENT ---
    // Physics Speed: ~500 km/h (Fast Visuals)
    // Display Speed: ~110 km/h (Realistic Readout)
    const shownSpeed = (realSpeedKmh / 4.5).toFixed(0); 
    
    ctx.fillText(`GEAR: ${car.gear}`, 20, 55);
    ctx.fillText(`RPM:  ${Math.floor(car.rpm)}`, 20, 75);
    ctx.fillText(`SPD:  ${shownSpeed} km/h`, 20, 95);
}