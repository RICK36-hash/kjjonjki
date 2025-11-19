export interface Boat {
    x: number;
    y: number;
    width: number;
    height: number;
    speed: number;
    color: string;
}

export interface Obstacle {
    id: number;
    x: number;
    y: number;
    width: number;
    height: number;
}

export enum GameState {
    IDLE = 'IDLE',
    PLAYING = 'PLAYING',
    GAME_OVER = 'GAME_OVER'
}