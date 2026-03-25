/**
 * app.js — Main Application Controller
 * 
 * Wires all modules together:
 * - Game loop: player move → validate → AI turn → update display
 * - Controls: new game, difficulty, educational mode toggle
 * - Coordinates between UI, Engine, and Visualization
 */

Chess.App = (() => {
    'use strict';

    let gameState = null;
    let aiDepth = 3;
    let playerColor = 'w';
    let isGameOver = false;

    /**
     * Initialize the application.
     */
    function init() {
        // Initialize UI
        const boardEl = document.getElementById('chessboard');
        Chess.UI.init(boardEl, onPlayerMove);

        // Initialize Tree Visualization
        const treeCanvas = document.getElementById('tree-canvas');
        Chess.Tree.init(treeCanvas);

        // Initialize Education Panel
        const eduPanel = document.getElementById('education-panel');
        Chess.Education.init(eduPanel);

        // --- Control Event Listeners ---

        // New Game button
        document.getElementById('btn-new-game').addEventListener('click', newGame);

        // Difficulty slider
        const depthSlider = document.getElementById('depth-slider');
        const depthValue = document.getElementById('depth-value');
        depthSlider.addEventListener('input', (e) => {
            aiDepth = parseInt(e.target.value);
            depthValue.textContent = aiDepth;
        });

        // Education toggle
        const eduToggle = document.getElementById('edu-toggle');
        eduToggle.addEventListener('change', (e) => {
            Chess.Education.setEnabled(e.target.checked);
            document.getElementById('education-panel').classList.toggle('hidden', !e.target.checked);
            document.getElementById('tree-section').classList.toggle('expanded', e.target.checked);
            Chess.Tree.resizeCanvas();
        });

        // Start first game
        newGame();
    }

    /**
     * Start a new game.
     */
    function newGame() {
        gameState = Chess.Board.createInitialState();
        isGameOver = false;

        // Update UI state reference
        Chess.UI.setGameState(gameState);
        Chess.UI.clearSelection();
        Chess.UI.setLastMove(null);
        Chess.UI.setPlayerTurn(playerColor === 'w');
        Chess.UI.renderBoard(gameState);
        Chess.UI.updateCaptured(gameState.capturedPieces);
        Chess.UI.updateMoveHistory([]);

        Chess.Tree.clear();
        Chess.Education.clear();

        updateStatus();
        resetAIStats();

        // If AI plays white, make AI move first
        if (playerColor !== 'w') {
            setTimeout(() => aiMove(), 300);
        }
    }

    /**
     * Handle player's move.
     */
    function onPlayerMove(move) {
        if (isGameOver) return;
        if (gameState.turn !== playerColor) return;

        // Apply the move
        Chess.Board.makeMove(gameState, move);

        // Update display — gameState is mutated, UI already has the reference
        Chess.UI.setLastMove(move);
        Chess.UI.renderBoard(gameState);
        Chess.UI.updateCaptured(gameState.capturedPieces);
        Chess.UI.updateMoveHistory(gameState.moveHistory);

        // Check game end
        if (checkGameEnd()) return;

        // AI's turn
        Chess.UI.setPlayerTurn(false);
        updateStatus('🤔 AI is thinking...');

        // Use setTimeout to let UI update before AI calculates
        setTimeout(() => aiMove(), 150);
    }

    /**
     * Execute AI move.
     */
    function aiMove() {
        if (isGameOver) return;

        const collectTree = true; // Always collect tree for visualization

        // Get best move from AI
        const result = Chess.AI.getBestMove(gameState, aiDepth, collectTree);

        if (!result.move) {
            checkGameEnd();
            return;
        }

        // Apply the AI's move
        Chess.Board.makeMove(gameState, result.move);

        // Update UI
        Chess.UI.setLastMove(result.move);
        Chess.UI.renderBoard(gameState);
        Chess.UI.updateCaptured(gameState.capturedPieces);
        Chess.UI.updateMoveHistory(gameState.moveHistory);

        // Update tree visualization (always)
        if (result.tree) {
            Chess.Tree.setTree(result.tree);
        }

        // Update education panel (only if enabled)
        if (Chess.Education.getEnabled()) {
            Chess.Education.showLog(result.log, result.stats);
        }

        // Update stats display (always)
        updateAIStats(result.stats);

        // Check game end
        if (checkGameEnd()) return;

        // Player's turn
        Chess.UI.setPlayerTurn(true);
        updateStatus();
    }

    /**
     * Check if the game has ended.
     */
    function checkGameEnd() {
        const status = Chess.Rules.getGameStatus(gameState);

        if (status.status === 'checkmate' || status.status === 'draw') {
            isGameOver = true;
            Chess.UI.setPlayerTurn(false);
            updateStatus(status.message);
            showGameOverModal(status);
            return true;
        }

        updateStatus(status.message);
        return false;
    }

    /**
     * Update status bar.
     */
    function updateStatus(message) {
        const statusEl = document.getElementById('game-status');
        if (!statusEl) return;

        if (message) {
            statusEl.textContent = message;
        } else {
            const status = Chess.Rules.getGameStatus(gameState);
            statusEl.textContent = status.message;
        }

        // Update turn indicator
        const turnEl = document.getElementById('turn-indicator');
        if (turnEl) {
            turnEl.className = 'turn-dot ' + (gameState.turn === 'w' ? 'white-turn' : 'black-turn');
        }
    }

    /**
     * Reset AI statistics display.
     */
    function resetAIStats() {
        const el = document.getElementById('ai-stats');
        if (!el) return;
        el.innerHTML = `
            <div class="ai-stat" style="color: var(--text-muted); font-size: 11px;">
                Waiting for AI move...
            </div>
        `;
    }

    /**
     * Update AI statistics display.
     */
    function updateAIStats(stats) {
        const el = document.getElementById('ai-stats');
        if (!el || !stats) return;

        const total = stats.nodesExplored + stats.nodesPruned;
        const prunePercent = total > 0 ? ((stats.nodesPruned / total) * 100).toFixed(1) : '0.0';

        el.innerHTML = `
            <div class="ai-stat">
                <span class="ai-stat-icon">📊</span>
                <span>Depth <strong>${stats.depth}</strong></span>
            </div>
            <div class="ai-stat">
                <span class="ai-stat-icon">🔍</span>
                <span><strong>${stats.nodesExplored.toLocaleString()}</strong> explored</span>
            </div>
            <div class="ai-stat">
                <span class="ai-stat-icon">✂️</span>
                <span><strong>${stats.nodesPruned.toLocaleString()}</strong> pruned</span>
            </div>
            <div class="ai-stat">
                <span class="ai-stat-icon">⚡</span>
                <span><strong>${prunePercent}%</strong> efficiency</span>
            </div>
            <div class="ai-stat">
                <span class="ai-stat-icon">⏱️</span>
                <span><strong>${stats.elapsed.toFixed(0)}</strong>ms</span>
            </div>
            <div class="ai-stat-bar">
                <div class="ai-stat-bar-explored" style="width: ${100 - parseFloat(prunePercent)}%"></div>
                <div class="ai-stat-bar-pruned" style="width: ${prunePercent}%"></div>
            </div>
        `;
    }

    /**
     * Show game over modal.
     */
    function showGameOverModal(status) {
        const modal = document.getElementById('game-over-modal');
        if (!modal) return;

        const title = modal.querySelector('.modal-title');
        const msg = modal.querySelector('.modal-message');

        if (status.status === 'checkmate') {
            const winner = gameState.turn === 'w' ? 'Black' : 'White';
            const playerSide = playerColor === 'w' ? 'White' : 'Black';
            title.textContent = winner === playerSide ? '🎉 You Win!' : '🤖 AI Wins!';
        } else {
            title.textContent = '🤝 Draw!';
        }
        msg.textContent = status.message;

        modal.classList.remove('hidden');

        // Close modal events
        const closeBtn = modal.querySelector('.modal-close');
        const playAgainBtn = modal.querySelector('.modal-play-again');

        const close = () => modal.classList.add('hidden');
        closeBtn.onclick = close;
        playAgainBtn.onclick = () => { close(); newGame(); };
    }

    return {
        init
    };
})();

// Boot the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    Chess.App.init();
});
