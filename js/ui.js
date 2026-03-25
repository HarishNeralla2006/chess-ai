/**
 * ui.js — Chess Board UI
 * 
 * Renders the chessboard, handles click-to-move interaction,
 * highlights legal moves, animates AI moves, and manages
 * captured pieces and move history display.
 */

Chess.UI = (() => {
    'use strict';

    const { coordToAlgebraic } = Chess.Board;
    const { generateMoves } = Chess.Moves;
    const { isInCheck } = Chess.Rules;

    // Unicode chess pieces
    const PIECE_UNICODE = {
        'wK': '♔', 'wQ': '♕', 'wR': '♖', 'wB': '♗', 'wN': '♘', 'wP': '♙',
        'bK': '♚', 'bQ': '♛', 'bR': '♜', 'bB': '♝', 'bN': '♞', 'bP': '♟'
    };

    // Piece names for capture display
    const PIECE_NAMES = {
        'P': 'Pawn', 'N': 'Knight', 'B': 'Bishop',
        'R': 'Rook', 'Q': 'Queen', 'K': 'King'
    };

    // Sort order for captured pieces
    const PIECE_ORDER = { 'Q': 0, 'R': 1, 'B': 2, 'N': 3, 'P': 4 };

    let boardElement = null;
    let selectedSquare = null;
    let legalMovesForSelected = [];
    let lastMove = null;
    let onMoveCallback = null;
    let isFlipped = false;
    let isPlayerTurn = true;
    let currentGameState = null;  // Always holds live reference

    /**
     * Initialize the UI.
     */
    function init(boardEl, moveCallback) {
        boardElement = boardEl;
        onMoveCallback = moveCallback;
    }

    /**
     * Set the current game state reference (called by app.js).
     */
    function setGameState(state) {
        currentGameState = state;
    }

    /**
     * Render the full board using the current game state.
     */
    function renderBoard(state) {
        if (!boardElement) return;
        // Always update our reference to the latest state
        if (state) currentGameState = state;
        const s = currentGameState;
        if (!s) return;

        boardElement.innerHTML = '';

        const inCheck = isInCheck(s, s.turn);
        const kingPos = Chess.Board.findKing(s, s.turn);

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const row = isFlipped ? 7 - r : r;
                const col = isFlipped ? 7 - c : c;

                const square = document.createElement('div');
                square.className = 'square';
                square.dataset.row = row;
                square.dataset.col = col;

                // Light/dark squares
                const isDark = (row + col) % 2 === 1;
                square.classList.add(isDark ? 'dark' : 'light');

                // Selected square
                if (selectedSquare && selectedSquare[0] === row && selectedSquare[1] === col) {
                    square.classList.add('selected');
                }

                // Last move highlight
                if (lastMove) {
                    if ((lastMove.from[0] === row && lastMove.from[1] === col) ||
                        (lastMove.to[0] === row && lastMove.to[1] === col)) {
                        square.classList.add('last-move');
                    }
                }

                // Legal move dots
                const isLegalTarget = legalMovesForSelected.some(
                    m => m.to[0] === row && m.to[1] === col
                );
                if (isLegalTarget) {
                    const piece = s.board[row][col];
                    if (piece) {
                        square.classList.add('legal-capture');
                    } else {
                        const dot = document.createElement('div');
                        dot.className = 'legal-move-dot';
                        square.appendChild(dot);
                    }
                }

                // Check highlight on king
                if (inCheck && kingPos && kingPos[0] === row && kingPos[1] === col) {
                    square.classList.add('in-check');
                }

                // Place piece
                const piece = s.board[row][col];
                if (piece) {
                    const pieceEl = document.createElement('span');
                    pieceEl.className = 'piece';
                    pieceEl.classList.add(piece[0] === 'w' ? 'white-piece' : 'black-piece');
                    pieceEl.textContent = PIECE_UNICODE[piece];
                    square.appendChild(pieceEl);
                }

                // Coordinates
                if (col === 0) {
                    const rank = document.createElement('span');
                    rank.className = 'coord-rank';
                    rank.textContent = 8 - row;
                    square.appendChild(rank);
                }
                if (row === 7) {
                    const file = document.createElement('span');
                    file.className = 'coord-file';
                    file.textContent = String.fromCharCode(97 + col);
                    square.appendChild(file);
                }

                // Click handler — always uses currentGameState (no stale closure)
                square.addEventListener('click', () => onSquareClick(row, col));

                boardElement.appendChild(square);
            }
        }
    }

    /**
     * Handle click on a square. Uses currentGameState so it's never stale.
     */
    function onSquareClick(row, col) {
        if (!isPlayerTurn || !currentGameState) return;
        const state = currentGameState;

        const piece = state.board[row][col];

        // If a piece is selected and clicking on a legal target, make the move
        if (selectedSquare) {
            const move = legalMovesForSelected.find(
                m => m.to[0] === row && m.to[1] === col
            );

            if (move) {
                // Check for promotion choice
                const movingPiece = state.board[selectedSquare[0]][selectedSquare[1]];
                if (movingPiece && movingPiece[1] === 'P' &&
                    (row === 0 || row === 7)) {
                    showPromotionDialog(move, movingPiece[0]);
                    return;
                }

                selectedSquare = null;
                legalMovesForSelected = [];
                lastMove = move;
                if (onMoveCallback) onMoveCallback(move);
                return;
            }

            // Clicking on another own piece — switch selection
            if (piece && piece[0] === state.turn) {
                selectedSquare = [row, col];
                const allMoves = generateMoves(state);
                legalMovesForSelected = allMoves.filter(
                    m => m.from[0] === row && m.from[1] === col
                );
                renderBoard();
                return;
            }

            // Clicking elsewhere — deselect
            selectedSquare = null;
            legalMovesForSelected = [];
            renderBoard();
            return;
        }

        // If clicking own piece, select it
        if (piece && piece[0] === state.turn) {
            selectedSquare = [row, col];
            const allMoves = generateMoves(state);
            legalMovesForSelected = allMoves.filter(
                m => m.from[0] === row && m.from[1] === col
            );
            renderBoard();
            return;
        }
    }

    /**
     * Show pawn promotion dialog.
     */
    function showPromotionDialog(move, color) {
        const dialog = document.getElementById('promotion-dialog');
        const options = dialog.querySelector('.promotion-options');
        options.innerHTML = '';

        for (const type of ['Q', 'R', 'B', 'N']) {
            const btn = document.createElement('button');
            btn.className = 'promotion-btn';
            btn.textContent = PIECE_UNICODE[color + type];
            btn.title = PIECE_NAMES[type];
            btn.addEventListener('click', () => {
                dialog.classList.add('hidden');
                const promoMove = { ...move, promotion: type };
                selectedSquare = null;
                legalMovesForSelected = [];
                lastMove = promoMove;
                if (onMoveCallback) onMoveCallback(promoMove);
            });
            options.appendChild(btn);
        }

        dialog.classList.remove('hidden');
    }

    /**
     * Update the captured pieces display.
     * capturedPieces.w = white pieces that have been captured (by black)
     * capturedPieces.b = black pieces that have been captured (by white)
     */
    function updateCaptured(capturedPieces) {
        if (!capturedPieces) return;
        // "By White" shows black pieces that were captured (capturedPieces.b)
        updateCapturedSide('white-captured', capturedPieces.b || []);
        // "By Black" shows white pieces that were captured (capturedPieces.w)
        updateCapturedSide('black-captured', capturedPieces.w || []);
    }

    function updateCapturedSide(elementId, pieces) {
        const el = document.getElementById(elementId);
        if (!el) return;

        if (!pieces || pieces.length === 0) {
            el.innerHTML = '<span style="color: var(--text-muted); font-size: 11px;">None</span>';
            return;
        }

        const sorted = [...pieces].sort((a, b) => {
            return (PIECE_ORDER[a[1]] || 5) - (PIECE_ORDER[b[1]] || 5);
        });

        el.innerHTML = sorted.map(p => {
            return `<span class="captured-piece ${p[0] === 'w' ? 'white-piece' : 'black-piece'}">${PIECE_UNICODE[p]}</span>`;
        }).join('');
    }

    /**
     * Update the move history display.
     */
    function updateMoveHistory(moveHistory) {
        const el = document.getElementById('move-history');
        if (!el) return;

        if (!moveHistory || moveHistory.length === 0) {
            el.innerHTML = '<span style="color: var(--text-muted); font-size: 11px;">No moves yet</span>';
            return;
        }

        el.innerHTML = '';
        for (let i = 0; i < moveHistory.length; i += 2) {
            const moveNum = Math.floor(i / 2) + 1;
            const row = document.createElement('div');
            row.className = 'move-row';

            const numEl = document.createElement('span');
            numEl.className = 'move-num';
            numEl.textContent = `${moveNum}.`;
            row.appendChild(numEl);

            const whiteMove = document.createElement('span');
            whiteMove.className = 'move-notation';
            whiteMove.textContent = moveHistory[i].notation || '??';
            row.appendChild(whiteMove);

            if (i + 1 < moveHistory.length) {
                const blackMove = document.createElement('span');
                blackMove.className = 'move-notation';
                blackMove.textContent = moveHistory[i + 1].notation || '??';
                row.appendChild(blackMove);
            }

            el.appendChild(row);
        }

        el.scrollTop = el.scrollHeight;
    }

    /**
     * Set the last move for highlighting.
     */
    function setLastMove(move) {
        lastMove = move;
    }

    /**
     * Set whether it's the player's turn (enable/disable clicking).
     */
    function setPlayerTurn(isTurn) {
        isPlayerTurn = isTurn;
        if (boardElement) {
            boardElement.classList.toggle('ai-thinking', !isTurn);
        }
    }

    /**
     * Clear selection.
     */
    function clearSelection() {
        selectedSquare = null;
        legalMovesForSelected = [];
    }

    return {
        init,
        setGameState,
        renderBoard,
        updateCaptured,
        updateMoveHistory,
        setLastMove,
        setPlayerTurn,
        clearSelection
    };
})();
