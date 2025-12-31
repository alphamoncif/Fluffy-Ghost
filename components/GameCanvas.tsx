import React, { useEffect, useRef, useCallback } from 'react';
import { GameState, Ghost, Obstacle, Particle, ObstacleType, Coin, GameSettings } from '../types';
import {
  GAME_SPEED_START,
  GRAVITY,
  JUMP_STRENGTH,
  OBSTACLE_WIDTH,
  OBSTACLE_GAP,
  GHOST_X,
  GHOST_RADIUS,
} from '../constants';

interface GameCanvasProps {
  gameState: GameState;
  setGameState: (state: GameState) => void;
  setScore: (score: number) => void;
  setCoins: (updater: (prev: number) => number) => void;
  score: number;
  settings: GameSettings;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, setGameState, setScore, score, setCoins, settings }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const scoreRef = useRef(score);
  
  // Game State Refs
  const ghostRef = useRef<Ghost>({ y: 0, velocity: 0, rotation: 0, frame: 0 });
  const obstaclesRef = useRef<Obstacle[]>([]);
  const coinsRef = useRef<Coin[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const frameCountRef = useRef(0);
  const speedRef = useRef(GAME_SPEED_START);

  // Sync ref with prop
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const spawnObstacle = (canvasWidth: number, canvasHeight: number) => {
    // Nightmare difficulty makes gaps smaller
    const gapSize = settings.difficulty === 'NIGHTMARE' ? OBSTACLE_GAP - 30 : OBSTACLE_GAP;
    
    const minGapTop = 80;
    const maxGapTop = canvasHeight - gapSize - 80;
    const gapTop = Math.floor(Math.random() * (maxGapTop - minGapTop + 1) + minGapTop);
    
    // Choose obstacle type
    const type = Math.random() > 0.5 ? ObstacleType.VINE : ObstacleType.RUIN;

    obstaclesRef.current.push({
      x: canvasWidth,
      gapTop,
      gapHeight: gapSize,
      width: OBSTACLE_WIDTH + 10,
      type,
      passed: false,
    });

    // Spawn Coin (50% chance) in the middle of the gap
    if (Math.random() > 0.3) {
        coinsRef.current.push({
            id: Math.random(),
            x: canvasWidth + (OBSTACLE_WIDTH + 10)/2,
            y: gapTop + gapSize/2,
            collected: false,
            frame: 0
        });
    }
  };

  const createParticles = (x: number, y: number, color: string, count: number, speedMult: number = 1) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        id: Math.random(),
        x,
        y,
        vx: (Math.random() - 0.5) * 6 * speedMult,
        vy: (Math.random() - 0.5) * 6 * speedMult,
        life: 1.0,
        color,
        size: Math.random() * 3 + 1,
      });
    }
  };

  // --- DRAWING FUNCTIONS ---

  const drawFreakyGhost = (ctx: CanvasRenderingContext2D, g: Ghost) => {
    ctx.save();
    ctx.translate(GHOST_X, g.y);
    // Rotate based on velocity
    ctx.rotate(g.rotation * 0.5);

    // 1. Shadow / Glow (Ectoplasm)
    ctx.shadowBlur = 30;
    ctx.shadowColor = 'rgba(100, 255, 100, 0.2)';

    // 2. Body Shape (Jagged, torn cloth)
    ctx.fillStyle = '#e2e8f0'; // Light grey/white
    ctx.beginPath();
    
    // Head (Distorted circle)
    const time = g.frame * 0.1;
    // Draw top curve with noise
    for(let i = 0; i <= Math.PI; i+=0.2) {
        const r = GHOST_RADIUS + Math.sin(time + i*5)*2;
        const x = Math.cos(i) * r;
        const y = Math.sin(i) * r * -1; // -1 because canvas Y is down
        if(i===0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }

    // Body sides (ragged)
    ctx.lineTo(-GHOST_RADIUS, GHOST_RADIUS * 1.5);
    
    // Bottom tattered edge
    const bottomY = GHOST_RADIUS * 1.5;
    const steps = 6;
    const w = GHOST_RADIUS * 2;
    for(let i=0; i<=steps; i++) {
        const x = -GHOST_RADIUS + (w/steps)*i;
        // Spiky bottom
        const y = bottomY + ((i%2===0) ? 10 : -5) + Math.sin(time*2 + i)*3;
        ctx.lineTo(x, y);
    }

    ctx.lineTo(GHOST_RADIUS, 0);
    ctx.closePath();
    ctx.fill();

    // 3. Eyes (Deeply Freaky)
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ef4444'; // Red glow
    
    // Left Eye
    ctx.fillStyle = '#1a0505'; // Dark socket
    ctx.beginPath();
    ctx.ellipse(-8, -5, 6, 8, Math.PI/12, 0, Math.PI*2);
    ctx.fill();

    // Right Eye (Slightly different size for crazy look)
    ctx.beginPath();
    ctx.ellipse(8, -5, 5, 7, -Math.PI/12, 0, Math.PI*2);
    ctx.fill();

    // Pupils (Glowing Red Dots)
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(-7 + Math.sin(time)*2, -5, 2, 0, Math.PI*2);
    ctx.arc(9 + Math.sin(time)*2, -5, 1.5, 0, Math.PI*2);
    ctx.fill();

    // 4. Mouth (Screaming/Stitched)
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#1a0505';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.quadraticCurveTo(0, 15, 5, 10); // Simple frown/gasp
    ctx.stroke();

    // 5. Smoke Particles (Trailing)
    if (Math.random() > 0.5) {
        particlesRef.current.push({
            id: Math.random(),
            x: GHOST_X - 10,
            y: g.y + 10,
            vx: -2 - Math.random(),
            vy: (Math.random()-0.5)*1,
            life: 0.8,
            color: 'rgba(50, 60, 60, 0.5)',
            size: Math.random() * 5 + 2
        });
    }

    ctx.restore();
  };

  const drawCoin = (ctx: CanvasRenderingContext2D, coin: Coin) => {
      ctx.save();
      ctx.translate(coin.x, coin.y);
      
      const scale = Math.abs(Math.sin(coin.frame * 0.1)); // Spin effect
      
      // Glow
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#facc15';
      
      // Coin Body
      ctx.scale(scale, 1);
      ctx.fillStyle = '#eab308'; // Gold
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI*2);
      ctx.fill();
      
      // Border
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Symbol
      ctx.fillStyle = '#713f12';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 1);
      
      ctx.restore();
  };

  const drawObstacle = (ctx: CanvasRenderingContext2D, obs: Obstacle, canvasHeight: number) => {
    const { x, width, gapTop, gapHeight, type } = obs;
    const bottomY = gapTop + gapHeight;
    const bottomH = canvasHeight - bottomY;

    // Helper: Draw Twisted Vine
    const drawVineBlock = (y: number, h: number, isTop: boolean) => {
        const grd = ctx.createLinearGradient(x, 0, x+width, 0);
        grd.addColorStop(0, '#1a1816');
        grd.addColorStop(0.5, '#36282b'); // Dark reddish brown
        grd.addColorStop(1, '#0f0e0d');
        ctx.fillStyle = grd;
        
        // Main block shape
        ctx.beginPath();
        ctx.moveTo(x + 5, y); // pinch in
        ctx.lineTo(x + width - 5, y);
        if(isTop) {
            ctx.lineTo(x + width, y + h - 10);
            // Jagged edge
            ctx.lineTo(x + width/2, y + h + 10);
            ctx.lineTo(x, y + h - 10);
        } else {
            ctx.lineTo(x + width, y + h);
            ctx.lineTo(x, y + h);
        }
        ctx.fill();

        // Thorns
        ctx.strokeStyle = '#4a0404'; // Blood red thorns
        ctx.lineWidth = 2;
        ctx.beginPath();
        for(let i=0; i<h; i+=40) {
            let py = y + i;
            if(!isTop) py = y + h - i;
            
            ctx.moveTo(x, py);
            ctx.lineTo(x - 10, py - 10); // Thorn sticking out left
            ctx.moveTo(x + width, py + 20);
            ctx.lineTo(x + width + 10, py + 10); // Thorn sticking out right
        }
        ctx.stroke();
    };

    // Helper: Draw Ancient Ruin
    const drawRuinBlock = (y: number, h: number, isTop: boolean) => {
        ctx.fillStyle = '#292524'; // Stone grey
        ctx.fillRect(x, y, width, h);
        
        // Cracks and moss
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width, h);
        
        // Mossy patches
        ctx.fillStyle = '#14532d'; // Dark green
        ctx.beginPath();
        ctx.arc(x + 10, y + h/2, 10, 0, Math.PI*2);
        ctx.fill();
        
        // Runes
        ctx.fillStyle = '#7f1d1d'; // Faded blood runes
        ctx.font = '20px serif';
        ctx.fillText('†', x + 10, y + h/2);
    };

    if (type === ObstacleType.VINE) {
        drawVineBlock(0, gapTop, true);
        drawVineBlock(bottomY, bottomH, false);
    } else {
        drawRuinBlock(0, gapTop, true);
        drawRuinBlock(bottomY, bottomH, false);
    }
  };

  const drawBackground = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // 1. Dark Sky
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#000000');
    grad.addColorStop(1, '#11001c'); // Dark purple hue
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Moon (Red/Blood moon)
    const moonX = width - 100;
    const moonY = 80;
    ctx.shadowBlur = 50;
    ctx.shadowColor = '#7f1d1d';
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 35, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 2. Parallax: Far Dead Trees (Slow)
    ctx.fillStyle = '#0a0a0a';
    const farOffset = -(time * 0.5) % width;
    
    const drawLayer1 = (ox: number) => {
        ctx.beginPath();
        for(let i=0; i<width; i+=100) {
            const h = 100 + Math.sin((i+ox)/100)*30;
            const x = ox + i;
            // Tree trunk
            ctx.rect(x, height - h, 15, h);
            // Branches
            ctx.moveTo(x, height - h + 20);
            ctx.lineTo(x - 20, height - h - 10);
            ctx.moveTo(x + 15, height - h + 30);
            ctx.lineTo(x + 40, height - h);
        }
        ctx.fill();
    };
    drawLayer1(farOffset);
    drawLayer1(farOffset + width);

    // 3. Parallax: Mid Twisted Forest (Medium)
    ctx.fillStyle = '#170e14'; // Very dark purplish brown
    const midOffset = -(time * 1.5) % width;
    
    const drawLayer2 = (ox: number) => {
        ctx.beginPath();
        ctx.moveTo(ox, height);
        for(let i=0; i<=width; i+=150) {
            const x = ox + i;
            // Ground curve
            const groundH = 50 + Math.cos((x)/200)*20;
            ctx.lineTo(x, height - groundH);
            
            // Big Tree
            const treeH = 200 + Math.random()*50; // Visual jitter ok here? No, needs stability.
            // Use sin for stability
            const stableTreeH = 250 + Math.sin(i)*50;
            
            // Trunk
            ctx.lineTo(x + 10, height - groundH - stableTreeH);
            ctx.lineTo(x + 40, height - groundH - stableTreeH);
            ctx.lineTo(x + 50, height - groundH);
        }
        ctx.lineTo(ox + width, height);
        ctx.lineTo(ox + width, height + 100);
        ctx.lineTo(ox, height + 100);
        ctx.fill();
    };
    drawLayer2(midOffset);
    drawLayer2(midOffset + width);

    // 4. Fog (Fast, Foreground)
    const fogGrad = ctx.createLinearGradient(0, height - 150, 0, height);
    fogGrad.addColorStop(0, 'rgba(30, 0, 30, 0)');
    fogGrad.addColorStop(1, 'rgba(50, 20, 40, 0.6)');
    ctx.fillStyle = fogGrad;
    const fogOffset = -(time * 3) % width;
    
    const drawFog = (ox: number) => {
        ctx.beginPath();
        ctx.moveTo(ox, height);
        for(let i=0; i<=width; i+=50) {
            ctx.lineTo(ox + i, height - 80 + Math.sin((i+ox+time)/100)*40);
        }
        ctx.lineTo(ox + width, height);
        ctx.fill();
    };
    drawFog(fogOffset);
    drawFog(fogOffset + width);
  };

  const resetGame = (canvas: HTMLCanvasElement) => {
    ghostRef.current = { y: canvas.height / 2, velocity: 0, rotation: 0, frame: 0 };
    obstaclesRef.current = [];
    coinsRef.current = [];
    particlesRef.current = [];
    frameCountRef.current = 0;
    speedRef.current = GAME_SPEED_START + (settings.difficulty === 'NIGHTMARE' ? 2 : 0);
    setScore(0);
    setCoins(prev => 0); // Reset UI coins
  };

  const loop = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // MENU STATE
    if (gameState === GameState.MENU) {
        drawBackground(ctx, canvas.width, canvas.height, time / 20);
        const hoverY = canvas.height/2 + Math.sin(time/400) * 30;
        drawFreakyGhost(ctx, {y: hoverY, rotation: 0, frame: time/50, velocity: 0});
        requestRef.current = requestAnimationFrame(loop);
        return;
    }

    // GAME OVER STATE
    if (gameState === GameState.GAME_OVER) {
         drawBackground(ctx, canvas.width, canvas.height, frameCountRef.current);
         obstaclesRef.current.forEach(ob => drawObstacle(ctx, ob, canvas.height));
         coinsRef.current.filter(c => !c.collected).forEach(c => drawCoin(ctx, c));
         
         // Update particles
         particlesRef.current.forEach((p, i) => {
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.02;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
            ctx.fill();
            ctx.globalAlpha = 1.0;
            if (p.life <= 0) particlesRef.current.splice(i, 1);
         });
         
         // Dead ghost (static or falling out of frame)
         if (ghostRef.current.y < canvas.height + 100) {
             ghostRef.current.y += 5;
             ghostRef.current.rotation += 0.1;
             drawFreakyGhost(ctx, ghostRef.current);
         }

         requestRef.current = requestAnimationFrame(loop);
         return;
    }

    // PLAYING STATE
    frameCountRef.current++;
    const speed = speedRef.current + (frameCountRef.current * 0.0001); // Gradual speed up

    // Physics
    ghostRef.current.velocity += GRAVITY;
    ghostRef.current.y += ghostRef.current.velocity;
    ghostRef.current.rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, (ghostRef.current.velocity * 0.1)));
    ghostRef.current.frame++;

    // Bounds Check
    if (ghostRef.current.y + GHOST_RADIUS > canvas.height || ghostRef.current.y - GHOST_RADIUS < 0) {
      handleGameOver();
    }

    // Spawn Obstacles
    if (obstaclesRef.current.length === 0 || 
        canvas.width - obstaclesRef.current[obstaclesRef.current.length - 1].x > (settings.difficulty === 'NIGHTMARE' ? 250 : 350)) {
        spawnObstacle(canvas.width, canvas.height);
    }

    // Update Obstacles
    for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
      let obs = obstaclesRef.current[i];
      obs.x -= speed;

      // Score for passing
      if (!obs.passed && obs.x + obs.width < GHOST_X - GHOST_RADIUS) {
        obs.passed = true;
        setScore(scoreRef.current + 1);
        // Visual flair
        createParticles(obs.x + obs.width/2, obs.gapTop + obs.gapHeight/2, '#555', 10);
      }

      // Remove off-screen
      if (obs.x + obs.width < 0) {
        obstaclesRef.current.splice(i, 1);
        continue;
      }

      // Collision Detection
      const buffer = 10; // slightly forgiving hitbox
      const ghostLeft = GHOST_X - GHOST_RADIUS + buffer;
      const ghostRight = GHOST_X + GHOST_RADIUS - buffer;
      const ghostTop = ghostRef.current.y - GHOST_RADIUS + buffer;
      const ghostBottom = ghostRef.current.y + GHOST_RADIUS - buffer;

      const obsLeft = obs.x;
      const obsRight = obs.x + obs.width;
      
      if (ghostRight > obsLeft && ghostLeft < obsRight) {
          if (ghostTop < obs.gapTop || ghostBottom > obs.gapTop + obs.gapHeight) {
              handleGameOver();
          }
      }
    }

    // Update Coins
    for (let i = coinsRef.current.length - 1; i >= 0; i--) {
        let coin = coinsRef.current[i];
        if (coin.collected) continue;
        
        coin.x -= speed;
        coin.frame++;

        // Remove off-screen
        if (coin.x < -50) {
            coinsRef.current.splice(i, 1);
            continue;
        }

        // Collision
        const dx = GHOST_X - coin.x;
        const dy = ghostRef.current.y - coin.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist < GHOST_RADIUS + 15) {
            coin.collected = true;
            setCoins(prev => prev + 1);
            createParticles(coin.x, coin.y, '#fbbf24', 15, 2); // Gold particles
            coinsRef.current.splice(i, 1);
        }
    }

    // DRAW FRAME
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground(ctx, canvas.width, canvas.height, frameCountRef.current * speed * 0.5);

    obstaclesRef.current.forEach(obs => drawObstacle(ctx, obs, canvas.height));
    coinsRef.current.forEach(coin => drawCoin(ctx, coin));
    
    // Draw Particles
    particlesRef.current.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        if (p.life <= 0) {
            particlesRef.current.splice(i, 1);
        } else {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }
    });

    drawFreakyGhost(ctx, ghostRef.current);

    requestRef.current = requestAnimationFrame(loop);
  }, [gameState, setScore, score, setCoins, settings]);

  const handleGameOver = () => {
    setGameState(GameState.GAME_OVER);
    // Blood particles
    createParticles(GHOST_X, ghostRef.current.y, '#991b1b', 30, 2); 
    createParticles(GHOST_X, ghostRef.current.y, '#ffffff', 10, 1);
  };

  const handleInput = useCallback((e?: Event) => {
    if (e && e.type === 'touchstart') e.preventDefault(); // Prevent scroll
    
    if (gameState === GameState.PLAYING) {
      ghostRef.current.velocity = JUMP_STRENGTH;
      // Smoke jump puff
      createParticles(GHOST_X, ghostRef.current.y + GHOST_RADIUS, 'rgba(100,100,100,0.5)', 5);
    }
  }, [gameState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        handleInput();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    const canvas = canvasRef.current;
    if (canvas) {
        canvas.addEventListener('mousedown', handleInput);
        canvas.addEventListener('touchstart', handleInput, {passive: false});
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (canvas) {
          canvas.removeEventListener('mousedown', handleInput);
          canvas.removeEventListener('touchstart', handleInput);
      }
    };
  }, [handleInput]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(requestRef.current);
  }, [loop]);

  // Initial Resize
  useEffect(() => {
    const handleResize = () => {
        if (canvasRef.current) {
            canvasRef.current.width = window.innerWidth;
            canvasRef.current.height = window.innerHeight;
        }
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // Reset when entering PLAYING
    if (gameState === GameState.PLAYING && frameCountRef.current === 0) {
        if (canvasRef.current) resetGame(canvasRef.current);
    }
    
    return () => window.removeEventListener('resize', handleResize);
  }, [gameState]);

  // Handle explicit reset request from App (when switching from GAME_OVER back to PLAYING)
  useEffect(() => {
    if (gameState === GameState.PLAYING && frameCountRef.current > 0) {
         // This block might run on re-renders, we only want to hard reset if it's a "fresh" start
         // But the App sets state to Playing. We can check if score is 0 and use that as trigger?
         // Actually, let's just rely on the parent component unmounting/remounting logic or just check if score is 0.
         if (score === 0 && coinsRef.current.length > 0) {
             if (canvasRef.current) resetGame(canvasRef.current);
         }
    }
    // Force reset if we just switched to playing
    if (gameState === GameState.PLAYING && obstaclesRef.current.length > 0 && score === 0) {
         if (canvasRef.current) resetGame(canvasRef.current);
    }
  }, [gameState, score]);

  return <canvas ref={canvasRef} className="block w-full h-full" />;
};

export default GameCanvas;
