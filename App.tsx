import React from 'react';
import { RiverRunGame } from './components/RiverRunGame';

const App: React.FC = () => {
  return (
    <div className="min-h-screen w-full bg-neutral-900 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md">
            <header className="mb-6 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600 tracking-tight">
                    River Boat Run
                </h1>
                <p className="text-neutral-400 text-sm mt-2">
                    Dodge the rocks. Survive the current.
                </p>
            </header>
            
            <main className="relative shadow-2xl rounded-xl overflow-hidden border border-neutral-700 bg-neutral-800">
                <RiverRunGame />
            </main>
            
            <footer className="mt-8 text-center text-neutral-500 text-xs">
                Use <span className="font-bold text-neutral-300">Arrow Keys</span> or <span className="font-bold text-neutral-300">Touch</span> to steer.
            </footer>
        </div>
    </div>
  );
};

export default App;