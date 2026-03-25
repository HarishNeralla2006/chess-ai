/**
 * rules.js — Chess Rules (Check, Checkmate, Stalemate, Draw)
 * 
 * Handles game-ending condition detection.
 */

Chess.Rules = (() => {
    'use strict';

    const { findKing } = Chess.Board;
    const { generateMoves, isSquareAttacked } = Chess.Moves;

    /**
     * Check if the given color's king is in check.
     */
    function isInCheck(state, color) {
        const kingPos = findKing(state, color);
        if (!kingPos) return false;
        const enemy = color === 'w' ? 'b' : 'w';
        return isSquareAttacked(state, kingPos[0], kingPos[1], enemy);
    }

    /**
     * Check if the current player is in checkmate.
     */
    function isCheckmate(state) {
        if (!isInCheck(state, state.turn)) return false;
        return generateMoves(state).length === 0;
    }

    /**
     * Check if the current position is stalemate.
     */
    function isStalemate(state) {
        if (isInCheck(state, state.turn)) return false;
        return generateMoves(state).length === 0;
    }

    /**
     * Check for draw conditions.
     */
    function isDraw(state) {
        // 50-move rule
        if (state.halfMoveClock >= 100) return 'fifty-move';

        // Insufficient material
        if (isInsufficientMaterial(state)) return 'insufficient';

        // Threefold repetition (simplified)
        if (isThreefoldRepetition(state)) return 'repetition';

        // Stalemate
        if (isStalemate(state)) return 'stalemate';

        return false;
    }

    /**
     * Check for insufficient material to checkmate.
     */
    function isInsufficientMaterial(state) {
        const pieces = { w: [], b: [] };
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = state.board[r][c];
                if (p) pieces[p[0]].push(p[1]);
            }
        }

        const wPieces = pieces.w.filter(t => t !== 'K');
        const bPieces = pieces.b.filter(t => t !== 'K');

        // K vs K
        if (wPieces.length === 0 && bPieces.length === 0) return true;

        // K vs K+B or K vs K+N
        if (wPieces.length === 0 && bPieces.length === 1 &&
            (bPieces[0] === 'B' || bPieces[0] === 'N')) return true;
        if (bPieces.length === 0 && wPieces.length === 1 &&
            (wPieces[0] === 'B' || wPieces[0] === 'N')) return true;

        return false;
    }

    /**
     * Simplified threefold repetition check.
     */
    function isThreefoldRepetition(state) {
        if (state.positionHistory.length < 6) return false;
        const current = Chess.Board.boardToString(state.board);
        let count = 0;
        for (const pos of state.positionHistory) {
            if (pos === current) count++;
            if (count >= 2) return true; // current makes it 3
        }
        return false;
    }

    /**
     * Get the current game status string.
     */
    function getGameStatus(state) {
        if (isCheckmate(state)) {
            const winner = state.turn === 'w' ? 'Black' : 'White';
            return { status: 'checkmate', message: `Checkmate! ${winner} wins!` };
        }

        const draw = isDraw(state);
        if (draw) {
            const messages = {
                'fifty-move': 'Draw by 50-move rule',
                'insufficient': 'Draw by insufficient material',
                'repetition': 'Draw by threefold repetition',
                'stalemate': 'Stalemate — Draw!'
            };
            return { status: 'draw', message: messages[draw] };
        }

        if (isInCheck(state, state.turn)) {
            return { status: 'check', message: `${state.turn === 'w' ? 'White' : 'Black'} is in check!` };
        }

        return { status: 'playing', message: `${state.turn === 'w' ? 'White' : 'Black'}'s turn` };
    }

    return {
        isInCheck,
        isCheckmate,
        isStalemate,
        isDraw,
        getGameStatus
    };
})();
