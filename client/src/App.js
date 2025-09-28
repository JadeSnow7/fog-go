import React from 'react';
import './App.css';
import GameBoard from './components/GameBoard';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>迷雾围棋 (Fog of Go)</h1>
        <p>传统围棋 + 战争迷雾机制</p>
      </header>
      <main>
        <GameBoard />
      </main>
    </div>
  );
}

export default App;
