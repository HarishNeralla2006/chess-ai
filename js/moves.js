/**
 * moves.js — Legal Move Generator
 * 
 * Generates all legal moves for the current side, including:
 * - Standard piece moves (pawn, knight, bishop, rook, queen, king)
 * - Castling (king-side and queen-side)
 * - En passant captures
 * - Pawn promotion
 */

Chess.Moves = (() => {
    'use strict';

    const { getPiece, findKing, cloneState, makeMove } = Chess.Board;

    // Direction vectors for sliding pieces
    const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const QUEEN_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];
    const KNIGHT_MOVES = [[-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]];
    const KING_MOVES = [[-1, -1], [-1, 0], [-1, 1], [0, -1],
    [0, 1], [1, -1], [1, 0], [1, 1]];

    /**
     * Generate all legal moves for the current player.
     */
    function generateMoves(state) {
        const pseudoLegal = generatePseudoLegalMoves(state);
        return pseudoLegal.filter(move => isMoveLegal(state, move));
    }

    /**
     * Generate all pseudo-legal moves (may leave own king in check).
     */
    function generatePseudoLegalMoves(state) {
        const moves = [];
        const color = state.turn;

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = state.board[r][c];
                if (!piece || piece[0] !== color) continue;

                const type = piece[1];
                switch (type) {
                    case 'P': generatePawnMoves(state, r, c, color, moves); break;
                    case 'N': generateKnightMoves(state, r, c, color, moves); break;
                    case 'B': generateSlidingMoves(state, r, c, color, BISHOP_DIRS, moves); break;
                    case 'R': generateSlidingMoves(state, r, c, color, ROOK_DIRS, moves); break;
                    case 'Q': generateSlidingMoves(state, r, c, color, QUEEN_DIRS, moves); break;
                    case 'K': generateKingMoves(state, r, c, color, moves); break;
                }
            }
        }
        return moves;
    }

    /**
     * Pawn moves: single push, double push, captures, en passant, promotion.
     */
    function generatePawnMoves(state, r, c, color, moves) {
        const dir = color === 'w' ? -1 : 1;
        const startRow = color === 'w' ? 6 : 1;
        const promoRow = color === 'w' ? 0 : 7;

        // Single push
        if (inBounds(r + dir, c) && !state.board[r + dir][c]) {
            if (r + dir === promoRow) {
                // Promotion
                for (const promo of ['Q', 'R', 'B', 'N']) {
                    moves.push({ from: [r, c], to: [r + dir, c], promotion: promo });
                }
            } else {
                moves.push({ from: [r, c], to: [r + dir, c] });
            }

            // Double push from starting row
            if (r === startRow && !state.board[r + 2 * dir][c]) {
                moves.push({ from: [r, c], to: [r + 2 * dir, c] });
            }
        }

        // Captures (including en passant)
        for (const dc of [-1, 1]) {
            const nr = r + dir;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;

            const target = state.board[nr][nc];
            const isEnPassant = state.enPassant &&
                nr === state.enPassant[0] && nc === state.enPassant[1];

            if (target && target[0] !== color) {
                if (nr === promoRow) {
                    for (const promo of ['Q', 'R', 'B', 'N']) {
                        moves.push({ from: [r, c], to: [nr, nc], promotion: promo });
                    }
                } else {
                    moves.push({ from: [r, c], to: [nr, nc] });
                }
            } else if (isEnPassant) {
                moves.push({ from: [r, c], to: [nr, nc], enPassant: true });
            }
        }
    }

    /**
     * Knight moves.
     */
    function generateKnightMoves(state, r, c, color, moves) {
        for (const [dr, dc] of KNIGHT_MOVES) {
            const nr = r + dr, nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = state.board[nr][nc];
            if (!target || target[0] !== color) {
                moves.push({ from: [r, c], to: [nr, nc] });
            }
        }
    }

    /**
     * Sliding piece moves (bishop, rook, queen).
     */
    function generateSlidingMoves(state, r, c, color, directions, moves) {
        for (const [dr, dc] of directions) {
            let nr = r + dr, nc = c + dc;
            while (inBounds(nr, nc)) {
                const target = state.board[nr][nc];
                if (!target) {
                    moves.push({ from: [r, c], to: [nr, nc] });
                } else {
                    if (target[0] !== color) {
                        moves.push({ from: [r, c], to: [nr, nc] });
                    }
                    break;
                }
                nr += dr;
                nc += dc;
            }
        }
    }

    /**
     * King moves including castling.
     */
    function generateKingMoves(state, r, c, color, moves) {
        // Normal king moves
        for (const [dr, dc] of KING_MOVES) {
            const nr = r + dr, nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = state.board[nr][nc];
            if (!target || target[0] !== color) {
                moves.push({ from: [r, c], to: [nr, nc] });
            }
        }

        // Castling
        const row = color === 'w' ? 7 : 0;
        if (r !== row || c !== 4) return;

        // Can't castle while in check
        if (isSquareAttacked(state, r, c, color === 'w' ? 'b' : 'w')) return;

        const enemy = color === 'w' ? 'b' : 'w';

        // King-side castling
        if ((color === 'w' && state.castling.wK) || (color === 'b' && state.castling.bK)) {
            if (!state.board[row][5] && !state.board[row][6] &&
                state.board[row][7] && state.board[row][7][1] === 'R') {
                if (!isSquareAttacked(state, row, 5, enemy) &&
                    !isSquareAttacked(state, row, 6, enemy)) {
                    moves.push({ from: [r, c], to: [row, 6], castling: 'K' });
                }
            }
        }

        // Queen-side castling
        if ((color === 'w' && state.castling.wQ) || (color === 'b' && state.castling.bQ)) {
            if (!state.board[row][3] && !state.board[row][2] && !state.board[row][1] &&
                state.board[row][0] && state.board[row][0][1] === 'R') {
                if (!isSquareAttacked(state, row, 3, enemy) &&
                    !isSquareAttacked(state, row, 2, enemy)) {
                    moves.push({ from: [r, c], to: [row, 2], castling: 'Q' });
                }
            }
        }
    }

    /**
     * Check if a square is attacked by the given attacker color.
     */
    function isSquareAttacked(state, row, col, attackerColor) {
        const board = state.board;

        // Knight attacks
        for (const [dr, dc] of KNIGHT_MOVES) {
            const nr = row + dr, nc = col + dc;
            if (inBounds(nr, nc) && board[nr][nc] === attackerColor + 'N') return true;
        }

        // Pawn attacks
        const pawnDir = attackerColor === 'w' ? 1 : -1;
        for (const dc of [-1, 1]) {
            const nr = row + pawnDir, nc = col + dc;
            if (inBounds(nr, nc) && board[nr][nc] === attackerColor + 'P') return true;
        }

        // King attacks
        for (const [dr, dc] of KING_MOVES) {
            const nr = row + dr, nc = col + dc;
            if (inBounds(nr, nc) && board[nr][nc] === attackerColor + 'K') return true;
        }

        // Sliding attacks — bishop/queen on diagonals
        for (const [dr, dc] of BISHOP_DIRS) {
            let nr = row + dr, nc = col + dc;
            while (inBounds(nr, nc)) {
                const p = board[nr][nc];
                if (p) {
                    if (p[0] === attackerColor && (p[1] === 'B' || p[1] === 'Q')) return true;
                    break;
                }
                nr += dr; nc += dc;
            }
        }

        // Sliding attacks — rook/queen on ranks/files
        for (const [dr, dc] of ROOK_DIRS) {
            let nr = row + dr, nc = col + dc;
            while (inBounds(nr, nc)) {
                const p = board[nr][nc];
                if (p) {
                    if (p[0] === attackerColor && (p[1] === 'R' || p[1] === 'Q')) return true;
                    break;
                }
                nr += dr; nc += dc;
            }
        }

        return false;
    }

    /**
     * Check if a move is legal (doesn't leave own king in check).
     */
    function isMoveLegal(state, move) {
        const testState = cloneState(state);
        makeMove(testState, move);
        const color = state.turn;
        const kingPos = findKing(testState, color);
        if (!kingPos) return false;
        const enemy = color === 'w' ? 'b' : 'w';
        return !isSquareAttacked(testState, kingPos[0], kingPos[1], enemy);
    }

    /**
     * Bounds check.
     */
    function inBounds(r, c) {
        return r >= 0 && r < 8 && c >= 0 && c < 8;
    }

    return {
        generateMoves,
        generatePseudoLegalMoves,
        isSquareAttacked,
        isMoveLegal
    };
})();
