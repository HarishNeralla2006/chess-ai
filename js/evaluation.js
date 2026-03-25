/**
 * evaluation.js — Board Evaluation Function
 * 
 * Evaluates a board position using:
 * - Material counting (centipawn values)
 * - Piece-square tables (positional bonuses)
 * 
 * Positive score = White advantage, Negative = Black advantage.
 */

Chess.Evaluation = (() => {
    'use strict';

    // --- Piece Values (centipawns) ---
    const PIECE_VALUES = {
        'P': 100,   // Pawn
        'N': 320,   // Knight
        'B': 330,   // Bishop
        'R': 500,   // Rook
        'Q': 900,   // Queen
        'K': 20000  // King
    };

    // --- Piece-Square Tables ---
    // Values from White's perspective; flipped for Black.
    // Bonuses encourage good piece placement (center control, development, king safety).

    const PST = {
        'P': [
            [0, 0, 0, 0, 0, 0, 0, 0],
            [50, 50, 50, 50, 50, 50, 50, 50],
            [10, 10, 20, 30, 30, 20, 10, 10],
            [5, 5, 10, 25, 25, 10, 5, 5],
            [0, 0, 0, 20, 20, 0, 0, 0],
            [5, -5, -10, 0, 0, -10, -5, 5],
            [5, 10, 10, -20, -20, 10, 10, 5],
            [0, 0, 0, 0, 0, 0, 0, 0]
        ],
        'N': [
            [-50, -40, -30, -30, -30, -30, -40, -50],
            [-40, -20, 0, 0, 0, 0, -20, -40],
            [-30, 0, 10, 15, 15, 10, 0, -30],
            [-30, 5, 15, 20, 20, 15, 5, -30],
            [-30, 0, 15, 20, 20, 15, 0, -30],
            [-30, 5, 10, 15, 15, 10, 5, -30],
            [-40, -20, 0, 5, 5, 0, -20, -40],
            [-50, -40, -30, -30, -30, -30, -40, -50]
        ],
        'B': [
            [-20, -10, -10, -10, -10, -10, -10, -20],
            [-10, 0, 0, 0, 0, 0, 0, -10],
            [-10, 0, 10, 10, 10, 10, 0, -10],
            [-10, 5, 5, 10, 10, 5, 5, -10],
            [-10, 0, 5, 10, 10, 5, 0, -10],
            [-10, 10, 10, 10, 10, 10, 10, -10],
            [-10, 5, 0, 0, 0, 0, 5, -10],
            [-20, -10, -10, -10, -10, -10, -10, -20]
        ],
        'R': [
            [0, 0, 0, 0, 0, 0, 0, 0],
            [5, 10, 10, 10, 10, 10, 10, 5],
            [-5, 0, 0, 0, 0, 0, 0, -5],
            [-5, 0, 0, 0, 0, 0, 0, -5],
            [-5, 0, 0, 0, 0, 0, 0, -5],
            [-5, 0, 0, 0, 0, 0, 0, -5],
            [-5, 0, 0, 0, 0, 0, 0, -5],
            [0, 0, 0, 5, 5, 0, 0, 0]
        ],
        'Q': [
            [-20, -10, -10, -5, -5, -10, -10, -20],
            [-10, 0, 0, 0, 0, 0, 0, -10],
            [-10, 0, 5, 5, 5, 5, 0, -10],
            [-5, 0, 5, 5, 5, 5, 0, -5],
            [0, 0, 5, 5, 5, 5, 0, -5],
            [-10, 5, 5, 5, 5, 5, 0, -10],
            [-10, 0, 5, 0, 0, 0, 0, -10],
            [-20, -10, -10, -5, -5, -10, -10, -20]
        ],
        'K': [
            [-30, -40, -40, -50, -50, -40, -40, -30],
            [-30, -40, -40, -50, -50, -40, -40, -30],
            [-30, -40, -40, -50, -50, -40, -40, -30],
            [-30, -40, -40, -50, -50, -40, -40, -30],
            [-20, -30, -30, -40, -40, -30, -30, -20],
            [-10, -20, -20, -20, -20, -20, -20, -10],
            [20, 20, 0, 0, 0, 0, 20, 20],
            [20, 30, 10, 0, 0, 10, 30, 20]
        ]
    };

    /**
     * Evaluate the board position.
     * Returns score in centipawns from White's perspective.
     * 
     * @param {Object} state - The game state
     * @returns {number} Evaluation score
     */
    function evaluateBoard(state) {
        let score = 0;

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = state.board[r][c];
                if (!piece) continue;

                const color = piece[0];
                const type = piece[1];
                const value = PIECE_VALUES[type] || 0;

                // Material value
                const materialSign = color === 'w' ? 1 : -1;
                score += materialSign * value;

                // Positional bonus from piece-square table
                const pst = PST[type];
                if (pst) {
                    // For White: use table as-is; for Black: flip the table vertically
                    const tableRow = color === 'w' ? r : 7 - r;
                    score += materialSign * pst[tableRow][c];
                }
            }
        }

        return score;
    }

    /**
     * Get friendly evaluation string.
     */
    function formatEvaluation(score) {
        const abs = Math.abs(score);
        if (abs >= 10000) return score > 0 ? '+M' : '-M';
        const pawns = (score / 100).toFixed(1);
        return score > 0 ? `+${pawns}` : `${pawns}`;
    }

    return {
        evaluateBoard,
        formatEvaluation,
        PIECE_VALUES
    };
})();
