import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Animated,
  Easing,
  StatusBar,
} from 'react-native';

const { width, height } = Dimensions.get('window');
const COLORS = ['#FF6B9D', '#C44DFF', '#4DFFB8', '#FFD94D', '#4D9DFF', '#FF8C4D'];

interface SquishBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: Animated.Value;
  color: string;
  opacity: Animated.Value;
}

export default function App() {
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'gameover'>('menu');
  const [highScore, setHighScore] = useState(0);
  const [balls, setBalls] = useState<SquishBall[]>([]);
  const [particles, setParticles] = useState<any[]>([]);
  const ballIdRef = useRef(0);
  const particleIdRef = useRef(0);

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setGameState('playing');
    setBalls([]);
    setParticles([]);
    ballIdRef.current = 0;
    spawnInitialBalls();
  };

  const spawnInitialBalls = () => {
    const initialBalls: SquishBall[] = [];
    for (let i = 0; i < 8; i++) {
      initialBalls.push(createBall());
    }
    setBalls(initialBalls);
  };

  const createBall = (): SquishBall => {
    const size = 60 + Math.random() * 30;
    return {
      id: ballIdRef.current++,
      x: Math.random() * (width - size),
      y: Math.random() * (height * 0.5) + 100,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      scale: new Animated.Value(1),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      opacity: new Animated.Value(1),
    };
  };

  const createParticles = (x: number, y: number, color: string) => {
    const newParticles = [];
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      newParticles.push({
        id: particleIdRef.current++,
        x,
        y,
        vx: Math.cos(angle) * (5 + Math.random() * 5),
        vy: Math.sin(angle) * (5 + Math.random() * 5),
        color,
        scale: new Animated.Value(1),
        opacity: new Animated.Value(1),
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  useEffect(() => {
    if (gameState !== 'playing') return;

    const interval = setInterval(() => {
      setBalls(prev => {
        return prev.map(ball => {
          let newX = ball.x + ball.vx;
          let newY = ball.y + ball.vy;
          let newVx = ball.vx;
          let newVy = ball.vy;

          if (newX <= 0 || newX >= width - 80) {
            newVx = -ball.vx;
            newX = Math.max(0, Math.min(width - 80, newX));
          }
          if (newY <= 100 || newY >= height - 150) {
            newVy = -ball.vy;
            newY = Math.max(100, Math.min(height - 150, newY));
          }

          return { ...ball, x: newX, y: newY, vx: newVx, vy: newVy };
        });
      });
    }, 16);

    return () => clearInterval(interval);
  }, [gameState]);

  useEffect(() => {
    if (gameState !== 'playing') return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setGameState('gameover');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState]);

  useEffect(() => {
    if (gameState === 'gameover' && score > highScore) {
      setHighScore(score);
    }
  }, [gameState, score, highScore]);

  const handleBallPress = useCallback((ball: SquishBall) => {
    if (gameState !== 'playing') return;

    // Squish animation
    Animated.sequence([
      Animated.timing(ball.scale, {
        toValue: 1.5,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(ball.scale, {
        toValue: 0.3,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      // Pop animation and particles
      createParticles(ball.x + 40, ball.y + 40, ball.color);
      
      setScore(prev => prev + 10);
      
      setBalls(prev => prev.filter(b => b.id !== ball.id));
      
      setTimeout(() => {
        setBalls(prev => [...prev, createBall()]);
      }, 300);
    }, 180);
  }, [gameState]);

  useEffect(() => {
    if (particles.length === 0) return;

    const timeout = setTimeout(() => {
      setParticles(prev => prev.slice(-20)); // Keep only last 20
    }, 100);

    return () => clearTimeout(timeout);
  }, [particles]);

  const renderMenu = () => (
    <View style={styles.menuContainer}>
      <Text style={styles.title}>🫧 SquiishPop 🫧</Text>
      <Text style={styles.subtitle}>Tap & Squish the Balls!</Text>
      <TouchableOpacity style={styles.playButton} onPress={startGame}>
        <Text style={styles.playButtonText}>PLAY</Text>
      </TouchableOpacity>
      {highScore > 0 && (
        <Text style={styles.highScore}>Best Score: {highScore}</Text>
      )}
    </View>
  );

  const renderGame = () => (
    <View style={styles.gameContainer}>
      <View style={styles.header}>
        <Text style={styles.scoreText}>Score: {score}</Text>
        <Text style={styles.timerText}>⏱ {timeLeft}s</Text>
      </View>
      
      {balls.map(ball => (
        <TouchableOpacity
          key={ball.id}
          onPress={() => handleBallPress(ball)}
          activeOpacity={0.8}
        >
          <Animated.View
            style={[
              styles.ball,
              {
                left: ball.x,
                top: ball.y,
                backgroundColor: ball.color,
                transform: [{ scale: ball.scale }],
              },
            ]}
          >
            <View style={styles.ballHighlight} />
          </Animated.View>
        </TouchableOpacity>
      ))}

      {particles.map(particle => (
        <Animated.View
          key={particle.id}
          style={[
            styles.particle,
            {
              left: particle.x,
              top: particle.y,
              backgroundColor: particle.color,
            },
          ]}
        />
      ))}
    </View>
  );

  const renderGameOver = () => (
    <View style={styles.menuContainer}>
      <Text style={styles.gameOverTitle}>Time's Up! 🎉</Text>
      <Text style={styles.finalScore}>Score: {score}</Text>
      {score >= highScore && score > 0 && (
        <Text style={styles.newHighScore}>🏆 New High Score! 🏆</Text>
      )}
      <TouchableOpacity style={styles.playButton} onPress={startGame}>
        <Text style={styles.playButtonText}>PLAY AGAIN</Text>
      </TouchableOpacity>
      <TouchableOpacity 
        style={styles.menuButton} 
        onPress={() => setGameState('menu')}
      >
        <Text style={styles.menuButtonText}>MAIN MENU</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      {gameState === 'menu' && renderMenu()}
      {gameState === 'playing' && renderGame()}
      {gameState === 'gameover' && renderGameOver()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF5F8',
  },
  menuContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#FF6B9D',
    marginBottom: 10,
    textShadowColor: '#FFD4E5',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#888',
    marginBottom: 40,
  },
  playButton: {
    backgroundColor: '#FF6B9D',
    paddingVertical: 18,
    paddingHorizontal: 60,
    borderRadius: 30,
    shadowColor: '#FF6B9D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  playButtonText: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  highScore: {
    marginTop: 20,
    fontSize: 16,
    color: '#C44DFF',
    fontWeight: '600',
  },
  gameContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  scoreText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF6B9D',
  },
  timerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4DFFB8',
  },
  ball: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ballHighlight: {
    position: 'absolute',
    top: 15,
    left: 15,
    width: 25,
    height: 15,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 12,
  },
  particle: {
    position: 'absolute',
    width: 15,
    height: 15,
    borderRadius: 7.5,
  },
  gameOverTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#4DFFB8',
    marginBottom: 20,
  },
  finalScore: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF6B9D',
    marginBottom: 10,
  },
  newHighScore: {
    fontSize: 20,
    color: '#C44DFF',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  menuButton: {
    marginTop: 15,
    paddingVertical: 12,
    paddingHorizontal: 40,
  },
  menuButtonText: {
    color: '#888',
    fontSize: 16,
    fontWeight: '600',
  },
});