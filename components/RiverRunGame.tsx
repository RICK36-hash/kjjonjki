import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Boat, Obstacle, GameState } from '../types';
import { Button } from './Button';

// Game Constants
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
const BOAT_WIDTH = 30;
const BOAT_HEIGHT = 60;
const SPAWN_RATE = 60; // Frames between spawns

export const RiverRunGame: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const requestRef = useRef<number>(0);
    const scoreRef = useRef<number>(0);
    
    // Game State Refs (Mutable for performance loop)
    const gameStateRef = useRef<GameState>(GameState.IDLE);
    const boatRef = useRef<Boat>({
        x: CANVAS_WIDTH / 2 - BOAT_WIDTH / 2,
        y: CANVAS_HEIGHT - 100,
        width: BOAT_WIDTH,
        height: BOAT_HEIGHT,
        speed: 5,
        color: '#8B4513'
    });
    const obstaclesRef = useRef<Obstacle[]>([]);
    const keysRef = useRef<{ [key: string]: boolean }>({});
    const frameCountRef = useRef<number>(0);
    const gameSpeedRef = useRef<number>(3);

    // React State for UI updates
    const [uiState, setUiState] = useState<GameState>(GameState.IDLE);
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);

    // Helper: Collision Detection
    const checkCollision = (rect1: {x: number, y: number, width: number, height: number}, rect2: {x: number, y: number, width: number, height: number}) => {
        return (
            rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.height + rect1.y > rect2.y
        );
    };

    // Helper: Draw Functions
    const drawBoat = (ctx: CanvasRenderingContext2D, boat: Boat) => {
        // Hull
        ctx.fillStyle = boat.color;
        ctx.beginPath();
        ctx.moveTo(boat.x, boat.y);
        ctx.lineTo(boat.x + boat.width, boat.y);
        ctx.lineTo(boat.x + boat.width, boat.y + boat.height - 10);
        ctx.quadraticCurveTo(boat.x + boat.width / 2, boat.y + boat.height + 10, boat.x, boat.y + boat.height - 10);
        ctx.fill();
        ctx.closePath();

        // Detail (Seat/Engine cover)
        ctx.fillStyle = "#5D4037";
        ctx.fillRect(boat.x + 5, boat.y + 20, boat.width - 10, 5);
        
        // Highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
        ctx.beginPath();
        ctx.moveTo(boat.x + 2, boat.y + 2);
        ctx.lineTo(boat.x + 10, boat.y + 2);
        ctx.lineTo(boat.x + 5, boat.y + boat.height - 15);
        ctx.fill();
    };

    const drawObstacle = (ctx: CanvasRenderingContext2D, obs: Obstacle) => {
        // Rock body
        const cx = obs.x + obs.width / 2;
        const cy = obs.y + obs.height / 2;
        const r = obs.width / 2;

        const gradient = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, r);
        gradient.addColorStop(0, "#777");
        gradient.addColorStop(1, "#444");

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        
        // Water ripple effect at base
        ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy + 5, r + 4, 0, Math.PI, false);
        ctx.stroke();
    };

    const drawBanks = (ctx: CanvasRenderingContext2D) => {
        ctx.fillStyle = "#1a5e42"; // Darker SeaGreen
        ctx.fillRect(0, 0, 20, CANVAS_HEIGHT); // Left
        ctx.fillRect(CANVAS_WIDTH - 20, 0, 20, CANVAS_HEIGHT); // Right
        
        // Bank details
        ctx.fillStyle = "#2e8b57";
        for(let i = 0; i < CANVAS_HEIGHT; i+=40) {
             ctx.beginPath();
             ctx.arc(0, i, 15, 0, Math.PI * 2);
             ctx.arc(CANVAS_WIDTH, i + 20, 15, 0, Math.PI * 2);
             ctx.fill();
        }
    };

    // Main Game Loop
    const animate = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (gameStateRef.current !== GameState.PLAYING) {
            // If not playing, just render the static scene once or stop
            return;
        }

        // Clear and Draw Background
        // Note: The CSS handles the blue gradient, but we clearRect to be safe
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        // Draw River Banks
        drawBanks(ctx);

        const boat = boatRef.current;

        // Movement Logic
        if (keysRef.current['ArrowRight'] || keysRef.current['Right']) {
            if (boat.x < CANVAS_WIDTH - boat.width - 20) {
                boat.x += boat.speed;
            }
        }
        if (keysRef.current['ArrowLeft'] || keysRef.current['Left']) {
            if (boat.x > 20) {
                boat.x -= boat.speed;
            }
        }

        // Draw Boat
        drawBoat(ctx, boat);

        // Obstacle Logic
        frameCountRef.current++;

        // Spawn
        if (frameCountRef.current % SPAWN_RATE === 0) {
            const size = Math.random() * 30 + 20;
            const randomX = Math.random() * (CANVAS_WIDTH - 40 - size) + 20;
            obstaclesRef.current.push({
                id: Date.now() + Math.random(),
                x: randomX,
                y: -50,
                width: size,
                height: size
            });
        }

        // Update Obstacles
        for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
            const obs = obstaclesRef.current[i];
            obs.y += gameSpeedRef.current;

            // Draw
            drawObstacle(ctx, obs);

            // Collision
            if (checkCollision(boat, obs)) {
                handleGameOver();
                return; // Stop loop
            }

            // Score & Remove
            if (obs.y > CANVAS_HEIGHT) {
                obstaclesRef.current.splice(i, 1);
                scoreRef.current += 1;
                
                // Update UI score less frequently or on change
                setScore(scoreRef.current);

                // Difficulty Ramp
                if (scoreRef.current % 5 === 0) {
                    gameSpeedRef.current = Math.min(gameSpeedRef.current + 0.2, 12);
                }
            }
        }

        requestRef.current = requestAnimationFrame(animate);
    }, []);

    // Game Control Functions
    const startGame = () => {
        // Reset Data
        boatRef.current = {
            x: CANVAS_WIDTH / 2 - BOAT_WIDTH / 2,
            y: CANVAS_HEIGHT - 100,
            width: BOAT_WIDTH,
            height: BOAT_HEIGHT,
            speed: 5,
            color: '#8B4513'
        };
        obstaclesRef.current = [];
        scoreRef.current = 0;
        gameSpeedRef.current = 3;
        frameCountRef.current = 0;
        
        setScore(0);
        gameStateRef.current = GameState.PLAYING;
        setUiState(GameState.PLAYING);
        
        requestRef.current = requestAnimationFrame(animate);
    };

    const handleGameOver = () => {
        gameStateRef.current = GameState.GAME_OVER;
        setUiState(GameState.GAME_OVER);
        cancelAnimationFrame(requestRef.current);
        if (scoreRef.current > highScore) {
            setHighScore(scoreRef.current);
        }
    };

    // Input Handlers
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            keysRef.current[e.key] = true;
            
            // Start game with Enter/Space if Idle or Game Over
            if ((e.key === 'Enter' || e.key === ' ') && gameStateRef.current !== GameState.PLAYING) {
                startGame();
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            keysRef.current[e.key] = false;
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            cancelAnimationFrame(requestRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [highScore]); // Re-bind if needed, but mainly run once. Dependencies minimal.

    // Touch/Mouse Controls for Mobile
    const handleTouchStart = (direction: 'left' | 'right') => {
        if (gameStateRef.current !== GameState.PLAYING) return;
        const key = direction === 'left' ? 'ArrowLeft' : 'ArrowRight';
        keysRef.current[key] = true;
    };

    const handleTouchEnd = (direction: 'left' | 'right') => {
        const key = direction === 'left' ? 'ArrowLeft' : 'ArrowRight';
        keysRef.current[key] = false;
    };

    return (
        <div className="relative group">
            {/* Game Canvas */}
            <canvas
                ref={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                className="block w-full h-auto bg-gradient-to-b from-sky-500 to-blue-700 cursor-crosshair"
                style={{ imageRendering: 'pixelated', maxWidth: '100%', aspectRatio: '2/3' }}
            />

            {/* UI Overlay: HUD */}
            <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10 pointer-events-none">
                <div className="bg-black/40 backdrop-blur-sm px-3 py-1 rounded-full border border-white/10 text-white font-mono">
                    SCORE: <span className="font-bold text-yellow-400">{score}</span>
                </div>
                {highScore > 0 && (
                     <div className="bg-black/40 backdrop-blur-sm px-3 py-1 rounded-full border border-white/10 text-neutral-300 font-mono text-xs">
                     BEST: <span className="font-bold text-white">{highScore}</span>
                 </div>
                )}
            </div>

            {/* UI Overlay: Screens */}
            {uiState === GameState.IDLE && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-20 text-center p-6">
                    <h2 className="text-4xl font-bold text-white mb-2 drop-shadow-md">Ready?</h2>
                    <p className="text-neutral-200 mb-8 max-w-[200px]">
                        Steer your boat safely through the treacherous river.
                    </p>
                    <Button onClick={startGame} className="animate-bounce">Start Engine</Button>
                </div>
            )}

            {uiState === GameState.GAME_OVER && (
                <div className="absolute inset-0 bg-red-900/80 backdrop-blur-md flex flex-col items-center justify-center z-20 text-center p-6 animate-in fade-in duration-300">
                    <h2 className="text-5xl font-black text-white mb-2 drop-shadow-lg tracking-tighter">CRASHED!</h2>
                    <div className="text-2xl text-white font-mono mb-8 bg-black/30 px-6 py-2 rounded-lg">
                        Score: {score}
                    </div>
                    <Button onClick={startGame}>Try Again</Button>
                </div>
            )}

            {/* Mobile Controls Overlay */}
            {uiState === GameState.PLAYING && (
                <div className="absolute inset-0 flex z-10 md:hidden">
                    <div 
                        className="w-1/2 h-full active:bg-white/5 transition-colors"
                        onTouchStart={(e) => { e.preventDefault(); handleTouchStart('left'); }}
                        onTouchEnd={(e) => { e.preventDefault(); handleTouchEnd('left'); }}
                        onMouseDown={() => handleTouchStart('left')}
                        onMouseUp={() => handleTouchEnd('left')}
                    />
                    <div 
                        className="w-1/2 h-full active:bg-white/5 transition-colors"
                        onTouchStart={(e) => { e.preventDefault(); handleTouchStart('right'); }}
                        onTouchEnd={(e) => { e.preventDefault(); handleTouchEnd('right'); }}
                        onMouseDown={() => handleTouchStart('right')}
                        onMouseUp={() => handleTouchEnd('right')}
                    />
                    {/* Visual hints for touch */}
                    <div className="absolute bottom-8 left-8 pointer-events-none opacity-50">
                         <div className="w-12 h-12 rounded-full border-2 border-white flex items-center justify-center">
                             <span className="text-white text-xl">←</span>
                         </div>
                    </div>
                    <div className="absolute bottom-8 right-8 pointer-events-none opacity-50">
                         <div className="w-12 h-12 rounded-full border-2 border-white flex items-center justify-center">
                             <span className="text-white text-xl">→</span>
                         </div>
                    </div>
                </div>
            )}
        </div>
    );
};