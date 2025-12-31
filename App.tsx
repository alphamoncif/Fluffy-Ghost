import React, { useState, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import { GameState, GameSettings } from './types';

// Icons
const PlayIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
);
const SettingsIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
);
const CoinIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="gold" stroke="#b45309" strokeWidth="2"><circle cx="12" cy="12" r="8"></circle><text x="12" y="16" textAnchor="middle" fill="#b45309" fontSize="12" fontFamily="sans-serif" fontWeight="bold">$</text></svg>
);

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<GameSettings>({
    difficulty: 'NORMAL'
  });

  useEffect(() => {
    const saved = localStorage.getItem('fluffy-ghost-highscore');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('fluffy-ghost-highscore', score.toString());
    }
  }, [score, highScore]);

  const startGame = () => {
    setScore(0);
    setCoins(0);
    setGameState(GameState.PLAYING);
  };

  const toMenu = () => {
    setGameState(GameState.MENU);
    setShowSettings(false);
  };

  const toggleDifficulty = () => {
      setSettings(prev => ({
          ...prev,
          difficulty: prev.difficulty === 'NORMAL' ? 'NIGHTMARE' : 'NORMAL'
      }));
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black text-white select-none font-horror">
      {/* Game Layer */}
      <GameCanvas 
        gameState={gameState} 
        setGameState={setGameState} 
        setScore={setScore} 
        score={score}
        setCoins={setCoins}
        settings={settings}
      />

      {/* UI Overlay: HUD */}
      {gameState === GameState.PLAYING && (
        <div className="absolute top-4 w-full flex justify-between px-8 pointer-events-none z-10">
          <div className="flex flex-col">
              <span className="text-xl text-slate-400">SCORE</span>
              <span className="text-4xl drop-shadow-lg text-white stroke-black">{score}</span>
          </div>
          <div className="flex flex-col items-end">
              <span className="text-xl text-yellow-400 flex items-center gap-2"><CoinIcon /> COINS</span>
              <span className="text-4xl drop-shadow-lg text-yellow-200">{coins}</span>
          </div>
        </div>
      )}

      {/* UI Overlay: Menu */}
      {gameState === GameState.MENU && !showSettings && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20">
          <div className="mb-12 flex flex-col items-center animate-pulse">
            <h1 className="text-7xl md:text-9xl text-red-600 drop-shadow-[0_0_15px_rgba(220,38,38,0.8)] tracking-widest text-center" style={{fontFamily: 'Creepster'}}>
              CURSED<br/>FLIGHT
            </h1>
            <p className="text-2xl text-stone-500 mt-4 tracking-[0.5em] uppercase">Enter the Dark Forest</p>
          </div>
          
          <div className="flex flex-col gap-6 w-64">
            <button 
                onClick={startGame}
                className="group relative w-full py-4 bg-red-900/80 hover:bg-red-700 border border-red-800 rounded text-2xl tracking-widest transition-all hover:scale-105 flex justify-center items-center gap-3 shadow-[0_0_20px_rgba(153,27,27,0.4)]"
            >
                <PlayIcon /> PLAY
            </button>

            <button 
                onClick={() => setShowSettings(true)}
                className="w-full py-3 bg-stone-800 hover:bg-stone-700 border border-stone-600 rounded text-xl text-stone-300 tracking-wider transition-all flex justify-center items-center gap-2"
            >
                <SettingsIcon /> SETTINGS
            </button>
          </div>
        </div>
      )}

      {/* UI Overlay: Settings */}
      {showSettings && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-30">
              <h2 className="text-5xl text-stone-300 mb-10 tracking-widest">SETTINGS</h2>
              
              <div className="w-80 space-y-8">
                  <div className="flex justify-between items-center">
                      <span className="text-2xl text-stone-400">DIFFICULTY</span>
                      <button 
                        onClick={toggleDifficulty}
                        className={`px-4 py-2 rounded border ${settings.difficulty === 'NIGHTMARE' ? 'bg-red-900 border-red-600 text-red-200' : 'bg-stone-800 border-stone-600 text-stone-200'}`}
                      >
                          {settings.difficulty}
                      </button>
                  </div>
              </div>

              <button 
                onClick={() => setShowSettings(false)}
                className="mt-16 px-8 py-3 bg-stone-800 hover:bg-stone-700 rounded border border-stone-600 text-xl"
              >
                  BACK
              </button>
          </div>
      )}

      {/* UI Overlay: Game Over */}
      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-950/60 backdrop-blur-sm z-30 animate-in fade-in duration-700">
          <h2 className="text-8xl text-red-600 mb-6 drop-shadow-[0_0_25px_rgba(0,0,0,1)] tracking-widest" style={{fontFamily: 'Creepster'}}>DIED</h2>
          
          <div className="bg-stone-900 p-8 rounded border-2 border-stone-700 shadow-2xl flex flex-col items-center gap-6 min-w-[320px]">
            <div className="flex justify-around w-full">
                <div className="flex flex-col items-center">
                    <span className="text-stone-500 text-sm tracking-widest">SCORE</span>
                    <span className="text-4xl text-stone-200">{score}</span>
                </div>
                <div className="flex flex-col items-center">
                    <span className="text-yellow-600 text-sm tracking-widest">COINS</span>
                    <span className="text-4xl text-yellow-500">{coins}</span>
                </div>
            </div>
            
            <div className="w-full h-px bg-stone-800"></div>
            
            <div className="flex flex-col items-center">
              <span className="text-stone-600 text-xs tracking-widest">BEST SCORE</span>
              <span className="text-2xl text-stone-400">{highScore}</span>
            </div>

            <div className="mt-4 flex gap-4 w-full">
              <button 
                onClick={startGame}
                className="flex-1 py-4 bg-red-800 hover:bg-red-700 text-red-100 rounded border border-red-900 shadow-lg transition-all flex justify-center items-center gap-2 hover:scale-105"
              >
                <PlayIcon /> RETRY
              </button>
              <button 
                onClick={toMenu}
                className="px-6 py-4 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded border border-stone-600 shadow-lg transition-all"
              >
                MENU
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div className="absolute bottom-2 right-4 text-xs text-stone-800 pointer-events-none">
        v2.0.0 - Cursed Forest Edition
      </div>
    </div>
  );
};

export default App;
