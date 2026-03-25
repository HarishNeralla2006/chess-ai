/**
 * board.js — Chess Board Representation
 * 
 * Manages the 8×8 board state, piece encoding, castling rights,
 * en passant tracking, and move/unmove operations.
 */

// Piece encoding: first char = color (w/b), second = type (K/Q/R/B/N/P)
// Empty square = null

const Chess = window.Chess || {};
window.Chess = Chess;

Chess.Board = (() => {
    'use strict';

    // --- Constants ---
    const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

    const PIECE_CHARS = {
        'K': 'wK', 'Q': 'wQ', 'R': 'wR', 'B': 'wB', 'N': 'wN', 'P': 'wP',
        'k': 'bK', 'q': 'bQ', 'r': 'bR', 'b': 'bB', 'n': 'bN', 'p': 'bP'
    };

    /**
     * Create a new game state from the starting position.
     */
    function createInitialState() {
        return parseFEN(INITIAL_FEN);
    }

    /**
     * Parse a FEN string into a game state object.
     */
    function parseFEN(fen) {
        const parts = fen.split(' ');
        const rows = parts[0].split('/');
        const board = [];

        for (let r = 0; r < 8; r++) {
            board[r] = [];
            let col = 0;
            for (const ch of rows[r]) {
                if (ch >= '1' && ch <= '8') {
                    for (let i = 0; i < parseInt(ch); i++) {
                        board[r][col++] = null;
                    }
                } else {
                    board[r][col++] = PIECE_CHARS[ch];
                }
            }
        }

        return {
            board: board,
            turn: parts[1] === 'w' ? 'w' : 'b',
            castling: {
                wK: parts[2].includes('K'),
                wQ: parts[2].includes('Q'),
                bK: parts[2].includes('k'),
                bQ: parts[2].includes('q')
            },
            enPassant: parts[3] === '-' ? null : algebraicToCoord(parts[3]),
            halfMoveClock: parseInt(parts[4]) || 0,
            fullMoveNumber: parseInt(parts[5]) || 1,
            capturedPieces: { w: [], b: [] },
            moveHistory: [],
            positionHistory: []
        };
    }

    /**
     * Convert algebraic notation (e.g., "e3") to [row, col].
     */
    function algebraicToCoord(sq) {
        return [8 - parseInt(sq[1]), sq.charCodeAt(0) - 97];
    }

    /**
     * Convert [row, col] to algebraic notation (e.g., "e3").
     */
    function coordToAlgebraic(row, col) {
        return String.fromCharCode(97 + col) + (8 - row);
    }

    /**
     * Deep clone a game state for search.
     */
    function cloneState(state) {
        return {
            board: state.board.map(row => [...row]),
            turn: state.turn,
            castling: { ...state.castling },
            enPassant: state.enPassant ? [...state.enPassant] : null,
            halfMoveClock: state.halfMoveClock,
            fullMoveNumber: state.fullMoveNumber,
            capturedPieces: {
                w: [...state.capturedPieces.w],
                b: [...state.capturedPieces.b]
            },
            moveHistory: [...state.moveHistory],
            positionHistory: [...state.positionHistory]
        };
    }

    /**
     * Apply a move to the state (mutates state).
     * Move format: { from: [r,c], to: [r,c], promotion?: 'Q'|'R'|'B'|'N', ... }
     * Returns the captured piece (or null).
     */
    function makeMove(state, move) {
        const { board } = state;
        const piece = board[move.from[0]][move.from[1]];
        const captured = board[move.to[0]][move.to[1]];
        const color = piece[0];
        const type = piece[1];

        // Save position hash for repetition detection
        state.positionHistory.push(boardToString(board));

        // Track captured piece
        if (captured) {
            state.capturedPieces[captured[0]].push(captured);
        }

        // Move the piece
        board[move.to[0]][move.to[1]] = piece;
        board[move.from[0]][move.from[1]] = null;

        // --- Special Moves ---

        // Pawn promotion
        if (type === 'P' && (move.to[0] === 0 || move.to[0] === 7)) {
            const promoType = move.promotion || 'Q';
            board[move.to[0]][move.to[1]] = color + promoType;
        }

        // En passant capture
        if (type === 'P' && state.enPassant &&
            move.to[0] === state.enPassant[0] && move.to[1] === state.enPassant[1]) {
            const capturedRow = color === 'w' ? move.to[0] + 1 : move.to[0] - 1;
            const epCaptured = board[capturedRow][move.to[1]];
            if (epCaptured) {
                state.capturedPieces[epCaptured[0]].push(epCaptured);
            }
            board[capturedRow][move.to[1]] = null;
        }

        // Set en passant square
        if (type === 'P' && Math.abs(move.to[0] - move.from[0]) === 2) {
            const epRow = (move.from[0] + move.to[0]) / 2;
            state.enPassant = [epRow, move.from[1]];
        } else {
            state.enPassant = null;
        }

        // Castling — move rook
        if (type === 'K') {
            const dCol = move.to[1] - move.from[1];
            if (Math.abs(dCol) === 2) {
                // King-side
                if (dCol > 0) {
                    board[move.from[0]][5] = board[move.from[0]][7];
                    board[move.from[0]][7] = null;
                }
                // Queen-side
                else {
                    board[move.from[0]][3] = board[move.from[0]][0];
                    board[move.from[0]][0] = null;
                }
            }
            // Revoke castling rights
            if (color === 'w') {
                state.castling.wK = false;
                state.castling.wQ = false;
            } else {
                state.castling.bK = false;
                state.castling.bQ = false;
            }
        }

        // Revoke castling if rook moves or is captured
        if (type === 'R') {
            if (color === 'w') {
                if (move.from[0] === 7 && move.from[1] === 7) state.castling.wK = false;
                if (move.from[0] === 7 && move.from[1] === 0) state.castling.wQ = false;
            } else {
                if (move.from[0] === 0 && move.from[1] === 7) state.castling.bK = false;
                if (move.from[0] === 0 && move.from[1] === 0) state.castling.bQ = false;
            }
        }
        // Rook captured on its starting square
        if (move.to[0] === 0 && move.to[1] === 7) state.castling.bK = false;
        if (move.to[0] === 0 && move.to[1] === 0) state.castling.bQ = false;
        if (move.to[0] === 7 && move.to[1] === 7) state.castling.wK = false;
        if (move.to[0] === 7 && move.to[1] === 0) state.castling.wQ = false;

        // Update clocks
        if (type === 'P' || captured) {
            state.halfMoveClock = 0;
        } else {
            state.halfMoveClock++;
        }
        if (color === 'b') {
            state.fullMoveNumber++;
        }

        // Switch turn
        state.turn = color === 'w' ? 'b' : 'w';

        // Save move to history
        state.moveHistory.push({
            ...move,
            piece: piece,
            captured: captured,
            notation: getMoveNotation(move, piece, captured, board)
        });

        return captured;
    }

    /**
     * Get simple move notation for display.
     */
    function getMoveNotation(move, piece, captured, board) {
        const type = piece[1];
        const toSq = coordToAlgebraic(move.to[0], move.to[1]);

        if (type === 'K' && Math.abs(move.to[1] - move.from[1]) === 2) {
            return move.to[1] > move.from[1] ? 'O-O' : 'O-O-O';
        }

        let notation = '';
        if (type !== 'P') {
            notation += type;
        }
        if (captured || (type === 'P' && move.from[1] !== move.to[1])) {
            if (type === 'P') notation += String.fromCharCode(97 + move.from[1]);
            notation += 'x';
        }
        notation += toSq;
        if (move.promotion) notation += '=' + move.promotion;
        return notation;
    }

    /**
     * Get piece at a square.
     */
    function getPiece(state, row, col) {
        if (row < 0 || row > 7 || col < 0 || col > 7) return undefined;
        return state.board[row][col];
    }

    /**
     * Convert board to string for position comparison.
     */
    function boardToString(board) {
        return board.map(row => row.map(p => p || '--').join('')).join('/');
    }

    /**
     * Find the king position for a given color.
     */
    function findKing(state, color) {
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (state.board[r][c] === color + 'K') return [r, c];
            }
        }
        return null;
    }

    return {
        createInitialState,
        cloneState,
        makeMove,
        getPiece,
        findKing,
        coordToAlgebraic,
        algebraicToCoord,
        boardToString,
        parseFEN
    };
})();
