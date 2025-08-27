// Premium Chess Arena - Luxury Edition JavaScript
class ZobristHashing {
    constructor() {
        this.pieceKeys = {};
        this.castlingKeys = {};
        this.enPassantKeys = {};
        this.blackToMoveKey = this.randomBitString();
        this.initializeKeys();
    }
    
    randomBitString() {
        return Math.floor(Math.random() * 0x7FFFFFFF);
    }
    
    initializeKeys() {
        const pieces = ['P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];
        
        for (const piece of pieces) {
            this.pieceKeys[piece] = {};
            for (let square = 0; square < 64; square++) {
                this.pieceKeys[piece][square] = this.randomBitString();
            }
        }
        
        this.castlingKeys = {
            whiteKingSide: this.randomBitString(),
            whiteQueenSide: this.randomBitString(),
            blackKingSide: this.randomBitString(),
            blackQueenSide: this.randomBitString()
        };
        
        for (let file = 0; file < 8; file++) {
            this.enPassantKeys[file] = this.randomBitString();
        }
    }
    
    hash(game) {
        let hash = 0;
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = game.board[row][col];
                if (piece) {
                    const square = row * 8 + col;
                    hash ^= this.pieceKeys[piece][square];
                }
            }
        }
        
        if (game.castlingRights.whiteKingSide) hash ^= this.castlingKeys.whiteKingSide;
        if (game.castlingRights.whiteQueenSide) hash ^= this.castlingKeys.whiteQueenSide;
        if (game.castlingRights.blackKingSide) hash ^= this.castlingKeys.blackKingSide;
        if (game.castlingRights.blackQueenSide) hash ^= this.castlingKeys.blackQueenSide;
        
        if (game.enPassantTarget) {
            hash ^= this.enPassantKeys[game.enPassantTarget.col];
        }
        
        if (game.currentPlayer === 'black') {
            hash ^= this.blackToMoveKey;
        }
        
        return hash;
    }
}

class TranspositionTable {
    constructor() {
        this.size = 262144;
        this.table = new Array(this.size);
        this.hits = 0;
        this.stores = 0;
    }
    
    store(key, depth, score, flag, bestMove) {
        const index = Math.abs(key) % this.size;
        this.table[index] = { key, depth, score, flag, bestMove };
        this.stores++;
    }
    
    probe(key, depth, alpha, beta) {
        const index = Math.abs(key) % this.size;
        const entry = this.table[index];
        
        if (!entry || entry.key !== key || entry.depth < depth) {
            return null;
        }
        
        this.hits++;
        
        if (entry.flag === 'exact') {
            return { score: entry.score, bestMove: entry.bestMove };
        }
        
        if (entry.flag === 'lower' && entry.score >= beta) {
            return { score: entry.score, bestMove: entry.bestMove };
        }
        
        if (entry.flag === 'upper' && entry.score <= alpha) {
            return { score: entry.score, bestMove: entry.bestMove };
        }
        
        return { bestMove: entry.bestMove };
    }
    
    clear() {
        this.table = new Array(this.size);
        this.hits = 0;
        this.stores = 0;
    }
}

class OpeningBook {
    constructor() {
        this.book = {
            "e2e4": { "e7e5": 450, "c7c5": 250, "e7e6": 150, "c7c6": 100, "d7d6": 50 },
            "e2e4 e7e5": { "g1f3": 400, "f2f4": 50, "d2d4": 30 },
            "e2e4 e7e5 g1f3": { "b8c6": 350, "d7d6": 100, "f7f5": 50 },
            "e2e4 e7e5 g1f3 b8c6": { "f1b5": 300, "f1c4": 150, "d2d4": 100 },
            "e2e4 c7c5": { "g1f3": 300, "b1c3": 100, "f2f4": 50 },
            "e2e4 c7c5 g1f3": { "d7d6": 200, "b8c6": 150, "g7g6": 100, "e7e6": 80 },
            "d2d4": { "d7d5": 350, "g8f6": 300, "f7f5": 200, "e7e6": 100, "g7g6": 50 },
            "d2d4 d7d5": { "c2c4": 300, "g1f3": 150, "e2e3": 100 },
            "d2d4 d7d5 c2c4": { "e7e6": 200, "c7c6": 150, "d5c4": 100, "g8f6": 80 },
            "d2d4 g8f6": { "c2c4": 250, "g1f3": 200, "f2f3": 50 },
            "d2d4 g8f6 c2c4": { "g7g6": 200, "e7e6": 150, "c7c5": 100 },
            "d2d4 g8f6 c2c4 g7g6": { "b1c3": 180, "g1f3": 150, "e2e4": 70 },
            "e2e4 e7e6": { "d2d4": 200, "g1f3": 100, "f2f4": 50 },
            "e2e4 e7e6 d2d4": { "d7d5": 180, "c7c5": 20 },
            "e2e4 c7c6": { "d2d4": 150, "g1f3": 100, "b1c3": 50 },
            "e2e4 c7c6 d2d4": { "d7d5": 140, "g7g6": 10 }
        };
        
        this.openingNames = {
            "e2e4 e7e5 g1f3 b8c6 f1b5": "Ruy Lopez",
            "e2e4 c7c5": "Sicilian Defense",
            "e2e4 c7c5 g1f3 d7d6": "Sicilian Dragon",
            "e2e4 c7c5 g1f3 b8c6": "Sicilian Accelerated Dragon",
            "d2d4 d7d5 c2c4": "Queen's Gambit",
            "d2d4 g8f6 c2c4 g7g6": "King's Indian Defense",
            "e2e4 e7e6": "French Defense",
            "e2e4 c7c6": "Caro-Kann Defense",
            "g1f3": "Réti Opening",
            "f2f4": "Bird's Opening"
        };
    }
    
    getBookMove(game) {
        const moveString = this.getMoveString(game);
        const bookMoves = this.book[moveString];
        
        if (!bookMoves) return null;
        
        const totalWeight = Object.values(bookMoves).reduce((sum, weight) => sum + weight, 0);
        let random = Math.random() * totalWeight;
        
        for (const [move, weight] of Object.entries(bookMoves)) {
            random -= weight;
            if (random <= 0) {
                return this.parseMove(move);
            }
        }
        
        return null;
    }
    
    getOpeningName(game) {
        const moveString = this.getMoveString(game);
        
        let longestMatch = "";
        let openingName = "";
        
        for (const [opening, name] of Object.entries(this.openingNames)) {
            if (moveString.startsWith(opening) && opening.length > longestMatch.length) {
                longestMatch = opening;
                openingName = name;
            }
        }
        
        return openingName;
    }
    
    getMoveString(game) {
        return game.moveHistory.map(move => 
            this.squareToAlgebraic(move.from) + this.squareToAlgebraic(move.to)
        ).join(' ');
    }
    
    squareToAlgebraic(square) {
        return String.fromCharCode(97 + square.col) + (8 - square.row);
    }
    
    parseMove(moveStr) {
        const from = {
            col: moveStr.charCodeAt(0) - 97,
            row: 8 - parseInt(moveStr[1])
        };
        const to = {
            col: moveStr.charCodeAt(2) - 97,
            row: 8 - parseInt(moveStr[3])
        };
        return { from, to };
    }
}

class ChessGame {
    constructor() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.gameState = 'playing';
        this.moveHistory = [];
        this.lastMove = null;
        this.enPassantTarget = null;
        this.castlingRights = {
            whiteKingSide: true,
            whiteQueenSide: true,
            blackKingSide: true,
            blackQueenSide: true
        };
        
        this.zobrist = new ZobristHashing();
        this.positionHash = this.zobrist.hash(this);
        this.halfMoveClock = 0;
        this.fullMoveNumber = 1;
        
        this.pieceValues = {
            'p': 100, 'n': 320, 'b': 330, 'r': 500, 'q': 900, 'k': 20000,
            'P': 100, 'N': 320, 'B': 330, 'R': 500, 'Q': 900, 'K': 20000
        };

        this.pieceSquareTables = {
            'p': [
                [0, 0, 0, 0, 0, 0, 0, 0],
                [50, 50, 50, 50, 50, 50, 50, 50],
                [10, 10, 20, 30, 30, 20, 10, 10],
                [5, 5, 10, 27, 27, 10, 5, 5],
                [0, 0, 0, 25, 25, 0, 0, 0],
                [5, -5, -10, 0, 0, -10, -5, 5],
                [5, 10, 10, -25, -25, 10, 10, 5],
                [0, 0, 0, 0, 0, 0, 0, 0]
            ],
            'n': [
                [-50, -40, -30, -30, -30, -30, -40, -50],
                [-40, -20, 0, 5, 5, 0, -20, -40],
                [-30, 5, 10, 15, 15, 10, 5, -30],
                [-30, 0, 15, 20, 20, 15, 0, -30],
                [-30, 5, 15, 20, 20, 15, 5, -30],
                [-30, 0, 10, 15, 15, 10, 0, -30],
                [-40, -20, 0, 0, 0, 0, -20, -40],
                [-50, -40, -20, -30, -30, -20, -40, -50]
            ],
            'b': [
                [-20, -10, -10, -10, -10, -10, -10, -20],
                [-10, 5, 0, 0, 0, 0, 5, -10],
                [-10, 10, 10, 10, 10, 10, 10, -10],
                [-10, 0, 10, 10, 10, 10, 0, -10],
                [-10, 5, 5, 10, 10, 5, 5, -10],
                [-10, 0, 5, 10, 10, 5, 0, -10],
                [-10, 0, 0, 0, 0, 0, 0, -10],
                [-20, -10, -40, -10, -10, -40, -10, -20]
            ],
            'r': [
                [0, 0, 0, 5, 5, 0, 0, 0],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [5, 10, 10, 10, 10, 10, 10, 5],
                [0, 0, 0, 0, 0, 0, 0, 0]
            ],
            'q': [
                [-20, -10, -10, -5, -5, -10, -10, -20],
                [-10, 0, 5, 0, 0, 0, 0, -10],
                [-10, 5, 5, 5, 5, 5, 0, -10],
                [0, 0, 5, 5, 5, 5, 0, -5],
                [-5, 0, 5, 5, 5, 5, 0, -5],
                [-10, 0, 5, 5, 5, 5, 0, -10],
                [-10, 0, 0, 0, 0, 0, 0, -10],
                [-20, -10, -10, -5, -5, -10, -10, -20]
            ],
            'k': [
                [20, 30, 10, 0, 0, 10, 30, 20],
                [20, 20, 0, 0, 0, 0, 20, 20],
                [-10, -20, -20, -20, -20, -20, -20, -10],
                [-20, -30, -30, -40, -40, -30, -30, -20],
                [-30, -40, -40, -50, -50, -40, -40, -30],
                [-30, -40, -40, -50, -50, -40, -40, -30],
                [-30, -40, -40, -50, -50, -40, -40, -30],
                [-30, -40, -40, -50, -50, -40, -40, -30]
            ]
        };
        
        this.endgamePieceSquareTables = {
            'k': [
                [-50, -30, -30, -30, -30, -30, -30, -50],
                [-30, -30, 0, 0, 0, 0, -30, -30],
                [-30, -10, 20, 30, 30, 20, -10, -30],
                [-30, -10, 30, 40, 40, 30, -10, -30],
                [-30, -10, 30, 40, 40, 30, -10, -30],
                [-30, -10, 20, 30, 30, 20, -10, -30],
                [-30, -20, -10, 0, 0, -10, -20, -30],
                [-50, -40, -30, -20, -20, -30, -40, -50]
            ]
        };
    }

    initializeBoard() {
        const board = Array(8).fill(null).map(() => Array(8).fill(null));
        
        const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
        for (let i = 0; i < 8; i++) {
            board[0][i] = backRank[i];
            board[1][i] = 'p';
            board[6][i] = 'P';
            board[7][i] = backRank[i].toUpperCase();
        }
        
        return board;
    }

    clone() {
        const cloned = new ChessGame();
        cloned.board = this.board.map(row => [...row]);
        cloned.currentPlayer = this.currentPlayer;
        cloned.gameState = this.gameState;
        cloned.moveHistory = [...this.moveHistory];
        cloned.lastMove = this.lastMove ? { ...this.lastMove } : null;
        cloned.enPassantTarget = this.enPassantTarget ? { ...this.enPassantTarget } : null;
        cloned.castlingRights = { ...this.castlingRights };
        cloned.positionHash = this.positionHash;
        cloned.halfMoveClock = this.halfMoveClock;
        cloned.fullMoveNumber = this.fullMoveNumber;
        return cloned;
    }

    isValidSquare(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    isPieceWhite(piece) {
        return piece && piece === piece.toUpperCase();
    }

    isPieceBlack(piece) {
        return piece && piece === piece.toLowerCase();
    }

    isPlayerPiece(piece, player) {
        if (!piece) return false;
        return player === 'white' ? this.isPieceWhite(piece) : this.isPieceBlack(piece);
    }

    isOpponentPiece(piece, player) {
        if (!piece) return false;
        return player === 'white' ? this.isPieceBlack(piece) : this.isPieceWhite(piece);
    }

    getValidMoves(fromRow, fromCol) {
        const piece = this.board[fromRow][fromCol];
        if (!piece || !this.isPlayerPiece(piece, this.currentPlayer)) {
            return [];
        }

        const moves = [];
        const pieceType = piece.toLowerCase();

        switch (pieceType) {
            case 'p': moves.push(...this.getPawnMoves(fromRow, fromCol)); break;
            case 'r': moves.push(...this.getRookMoves(fromRow, fromCol)); break;
            case 'n': moves.push(...this.getKnightMoves(fromRow, fromCol)); break;
            case 'b': moves.push(...this.getBishopMoves(fromRow, fromCol)); break;
            case 'q': moves.push(...this.getQueenMoves(fromRow, fromCol)); break;
            case 'k': moves.push(...this.getKingMoves(fromRow, fromCol)); break;
        }

        return moves.filter(move => !this.wouldBeInCheck(fromRow, fromCol, move.row, move.col));
    }

    getPawnMoves(row, col) {
        const moves = [];
        const piece = this.board[row][col];
        const isWhite = this.isPieceWhite(piece);
        const direction = isWhite ? -1 : 1;
        const startRow = isWhite ? 6 : 1;

        if (this.isValidSquare(row + direction, col) && !this.board[row + direction][col]) {
            moves.push({ row: row + direction, col });
            
            if (row === startRow && !this.board[row + 2 * direction][col]) {
                moves.push({ row: row + 2 * direction, col });
            }
        }

        for (const deltaCol of [-1, 1]) {
            const newRow = row + direction;
            const newCol = col + deltaCol;
            
            if (this.isValidSquare(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (target && this.isOpponentPiece(target, this.currentPlayer)) {
                    moves.push({ row: newRow, col: newCol });
                }
                
                if (this.enPassantTarget && 
                    this.enPassantTarget.row === newRow && 
                    this.enPassantTarget.col === newCol) {
                    moves.push({ row: newRow, col: newCol, enPassant: true });
                }
            }
        }

        return moves;
    }

    getRookMoves(row, col) {
        const moves = [];
        const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];

        for (const [dRow, dCol] of directions) {
            for (let i = 1; i < 8; i++) {
                const newRow = row + i * dRow;
                const newCol = col + i * dCol;

                if (!this.isValidSquare(newRow, newCol)) break;

                const target = this.board[newRow][newCol];
                if (!target) {
                    moves.push({ row: newRow, col: newCol });
                } else {
                    if (this.isOpponentPiece(target, this.currentPlayer)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                    break;
                }
            }
        }

        return moves;
    }

    getKnightMoves(row, col) {
        const moves = [];
        const knightMoves = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];

        for (const [dRow, dCol] of knightMoves) {
            const newRow = row + dRow;
            const newCol = col + dCol;

            if (this.isValidSquare(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (!target || this.isOpponentPiece(target, this.currentPlayer)) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }

        return moves;
    }

    getBishopMoves(row, col) {
        const moves = [];
        const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

        for (const [dRow, dCol] of directions) {
            for (let i = 1; i < 8; i++) {
                const newRow = row + i * dRow;
                const newCol = col + i * dCol;

                if (!this.isValidSquare(newRow, newCol)) break;

                const target = this.board[newRow][newCol];
                if (!target) {
                    moves.push({ row: newRow, col: newCol });
                } else {
                    if (this.isOpponentPiece(target, this.currentPlayer)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                    break;
                }
            }
        }

        return moves;
    }

    getQueenMoves(row, col) {
        return [...this.getRookMoves(row, col), ...this.getBishopMoves(row, col)];
    }

    getKingMoves(row, col) {
        const moves = [];
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],           [0, 1],
            [1, -1],  [1, 0],  [1, 1]
        ];

        for (const [dRow, dCol] of directions) {
            const newRow = row + dRow;
            const newCol = col + dCol;

            if (this.isValidSquare(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (!target || this.isOpponentPiece(target, this.currentPlayer)) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }

        if (this.canCastle(row, col, 'kingside')) {
            moves.push({ row, col: col + 2, castling: 'kingside' });
        }
        if (this.canCastle(row, col, 'queenside')) {
            moves.push({ row, col: col - 2, castling: 'queenside' });
        }

        return moves;
    }

    canCastle(row, col, side) {
        const piece = this.board[row][col];
        if (!piece || piece.toLowerCase() !== 'k') return false;

        const isWhite = this.isPieceWhite(piece);
        const player = isWhite ? 'white' : 'black';
        
        if (this.isInCheck(player)) return false;

        if (side === 'kingside') {
            const rights = isWhite ? this.castlingRights.whiteKingSide : this.castlingRights.blackKingSide;
            if (!rights) return false;

            if (this.board[row][col + 1] || this.board[row][col + 2]) return false;

            return !this.wouldBeInCheck(row, col, row, col + 1) && 
                   !this.wouldBeInCheck(row, col, row, col + 2);
        } else {
            const rights = isWhite ? this.castlingRights.whiteQueenSide : this.castlingRights.blackQueenSide;
            if (!rights) return false;

            if (this.board[row][col - 1] || this.board[row][col - 2] || this.board[row][col - 3]) return false;

            return !this.wouldBeInCheck(row, col, row, col - 1) && 
                   !this.wouldBeInCheck(row, col, row, col - 2);
        }
    }

    wouldBeInCheck(fromRow, fromCol, toRow, toCol) {
        const originalPiece = this.board[toRow][toCol];
        const movingPiece = this.board[fromRow][fromCol];
        
        this.board[toRow][toCol] = movingPiece;
        this.board[fromRow][fromCol] = null;

        const inCheck = this.isInCheck(this.currentPlayer);

        this.board[fromRow][fromCol] = movingPiece;
        this.board[toRow][toCol] = originalPiece;

        return inCheck;
    }

    isInCheck(player) {
        const kingPos = this.findKing(player);
        if (!kingPos) return false;

        const opponent = player === 'white' ? 'black' : 'white';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && this.isPlayerPiece(piece, opponent)) {
                    const attacks = this.getPieceAttacks(row, col);
                    if (attacks.some(move => move.row === kingPos.row && move.col === kingPos.col)) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    getPieceAttacks(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];

        const pieceType = piece.toLowerCase();
        const originalPlayer = this.currentPlayer;
        this.currentPlayer = this.isPieceWhite(piece) ? 'white' : 'black';

        let attacks = [];
        switch (pieceType) {
            case 'p': attacks = this.getPawnAttacks(row, col); break;
            case 'r': attacks = this.getRookMoves(row, col); break;
            case 'n': attacks = this.getKnightMoves(row, col); break;
            case 'b': attacks = this.getBishopMoves(row, col); break;
            case 'q': attacks = this.getQueenMoves(row, col); break;
            case 'k': attacks = this.getKingAttacks(row, col); break;
        }

        this.currentPlayer = originalPlayer;
        return attacks;
    }

    getPawnAttacks(row, col) {
        const piece = this.board[row][col];
        const isWhite = this.isPieceWhite(piece);
        const direction = isWhite ? -1 : 1;
        const attacks = [];

        for (const deltaCol of [-1, 1]) {
            const newRow = row + direction;
            const newCol = col + deltaCol;
            
            if (this.isValidSquare(newRow, newCol)) {
                attacks.push({ row: newRow, col: newCol });
            }
        }

        return attacks;
    }

    getKingAttacks(row, col) {
        const attacks = [];
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],           [0, 1],
            [1, -1],  [1, 0],  [1, 1]
        ];

        for (const [dRow, dCol] of directions) {
            const newRow = row + dRow;
            const newCol = col + dCol;

            if (this.isValidSquare(newRow, newCol)) {
                attacks.push({ row: newRow, col: newCol });
            }
        }

        return attacks;
    }

    findKing(player) {
        const kingPiece = player === 'white' ? 'K' : 'k';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (this.board[row][col] === kingPiece) {
                    return { row, col };
                }
            }
        }
        
        return null;
    }

    makeMove(fromRow, fromCol, toRow, toCol, promotion = null) {
        const piece = this.board[fromRow][fromCol];
        const targetPiece = this.board[toRow][toCol];
        
        const validMoves = this.getValidMoves(fromRow, fromCol);
        const isValidMove = validMoves.some(move => move.row === toRow && move.col === toCol);
        
        if (!isValidMove) return false;

        const move = {
            from: { row: fromRow, col: fromCol },
            to: { row: toRow, col: toCol },
            piece,
            captured: targetPiece,
            castling: null,
            enPassant: null,
            promotion: null
        };

        const targetMove = validMoves.find(m => m.row === toRow && m.col === toCol);

        if (targetMove && targetMove.enPassant) {
            const captureRow = this.currentPlayer === 'white' ? toRow + 1 : toRow - 1;
            move.captured = this.board[captureRow][toCol];
            this.board[captureRow][toCol] = null;
            move.enPassant = true;
        }

        if (targetMove && targetMove.castling) {
            const rookFromCol = targetMove.castling === 'kingside' ? 7 : 0;
            const rookToCol = targetMove.castling === 'kingside' ? 5 : 3;
            
            this.board[toRow][rookToCol] = this.board[fromRow][rookFromCol];
            this.board[fromRow][rookFromCol] = null;
            move.castling = targetMove.castling;
        }

        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = null;

        if (piece.toLowerCase() === 'p' && (toRow === 0 || toRow === 7)) {
            const promotedPiece = promotion || (this.currentPlayer === 'white' ? 'Q' : 'q');
            this.board[toRow][toCol] = promotedPiece;
            move.promotion = promotedPiece;
        }

        this.updateCastlingRights(fromRow, fromCol, toRow, toCol);

        this.enPassantTarget = null;
        if (piece.toLowerCase() === 'p' && Math.abs(toRow - fromRow) === 2) {
            this.enPassantTarget = { row: (fromRow + toRow) / 2, col: toCol };
        }

        if (piece.toLowerCase() === 'p' || targetPiece) {
            this.halfMoveClock = 0;
        } else {
            this.halfMoveClock++;
        }

        if (this.currentPlayer === 'black') {
            this.fullMoveNumber++;
        }

        this.lastMove = { from: { row: fromRow, col: fromCol }, to: { row: toRow, col: toCol } };
        this.moveHistory.push(move);
        this.positionHash = this.zobrist.hash(this);
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        this.updateGameState();

        return true;
    }

    updateCastlingRights(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[toRow][toCol];
        
        if (piece && piece.toLowerCase() === 'k') {
            if (this.isPieceWhite(piece)) {
                this.castlingRights.whiteKingSide = false;
                this.castlingRights.whiteQueenSide = false;
            } else {
                this.castlingRights.blackKingSide = false;
                this.castlingRights.blackQueenSide = false;
            }
        }

        const positions = [
            [0, 0, 'blackQueenSide'], [0, 7, 'blackKingSide'],
            [7, 0, 'whiteQueenSide'], [7, 7, 'whiteKingSide']
        ];

        for (const [row, col, right] of positions) {
            if ((fromRow === row && fromCol === col) || (toRow === row && toCol === col)) {
                this.castlingRights[right] = false;
            }
        }
    }

    updateGameState() {
        const hasValidMoves = this.hasValidMoves(this.currentPlayer);
        const inCheck = this.isInCheck(this.currentPlayer);

        if (!hasValidMoves) {
            this.gameState = inCheck ? 'checkmate' : 'stalemate';
        } else if (inCheck) {
            this.gameState = 'check';
        } else if (this.halfMoveClock >= 100) {
            this.gameState = 'draw';
        } else {
            this.gameState = 'playing';
        }
    }

    hasValidMoves(player) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && this.isPlayerPiece(piece, player)) {
                    if (this.getValidMoves(row, col).length > 0) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    getAllValidMoves(player) {
        const allMoves = [];
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && this.isPlayerPiece(piece, player)) {
                    const moves = this.getValidMoves(row, col);
                    for (const move of moves) {
                        allMoves.push({
                            from: { row, col },
                            to: { row: move.row, col: move.col },
                            piece,
                            captured: this.board[move.row][move.col]
                        });
                    }
                }
            }
        }
        return allMoves;
    }

    evaluatePosition() {
        let score = 0;
        let gamePhase = this.getGamePhase();

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (!piece) continue;

                const isWhite = this.isPieceWhite(piece);
                const pieceType = piece.toLowerCase();
                const multiplier = isWhite ? 1 : -1;

                score += this.pieceValues[piece] * multiplier;

                const table = gamePhase === 'endgame' && this.endgamePieceSquareTables[pieceType] 
                    ? this.endgamePieceSquareTables[pieceType]
                    : this.pieceSquareTables[pieceType];
                
                if (table) {
                    const tableRow = isWhite ? row : 7 - row;
                    score += table[tableRow][col] * multiplier * 0.3;
                }
            }
        }

        score += this.evaluateKingSafety('white') - this.evaluateKingSafety('black');
        score += this.evaluatePawnStructure('white') - this.evaluatePawnStructure('black');

        const whiteMobility = this.getAllValidMoves('white').length;
        const blackMobility = this.getAllValidMoves('black').length;
        score += (whiteMobility - blackMobility) * 10;

        return score;
    }

    getGamePhase() {
        let materialCount = 0;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.toLowerCase() !== 'k' && piece.toLowerCase() !== 'p') {
                    materialCount += this.pieceValues[piece];
                }
            }
        }
        
        if (materialCount < 1300) return 'endgame';
        if (materialCount < 2600) return 'middlegame';
        return 'opening';
    }

    evaluateKingSafety(player) {
        const kingPos = this.findKing(player);
        if (!kingPos) return -1000;

        let safety = 0;
        const isWhite = player === 'white';
        
        const pawnDirection = isWhite ? -1 : 1;
        for (let col = Math.max(0, kingPos.col - 1); col <= Math.min(7, kingPos.col + 1); col++) {
            const pawnRow = kingPos.row + pawnDirection;
            if (this.isValidSquare(pawnRow, col)) {
                const piece = this.board[pawnRow][col];
                if (piece && piece === (isWhite ? 'P' : 'p')) {
                    safety += 30;
                } else {
                    safety -= 20;
                }
            }
        }

        return safety;
    }

    evaluatePawnStructure(player) {
        let score = 0;
        const isWhite = player === 'white';
        const pawnChar = isWhite ? 'P' : 'p';
        
        for (let col = 0; col < 8; col++) {
            let pawns = [];
            for (let row = 0; row < 8; row++) {
                if (this.board[row][col] === pawnChar) {
                    pawns.push(row);
                }
            }
            
            if (pawns.length === 0) continue;
            
            if (pawns.length > 1) {
                score -= 25 * (pawns.length - 1);
            }
            
            let hasNeighbor = false;
            for (const neighborCol of [col - 1, col + 1]) {
                if (neighborCol >= 0 && neighborCol < 8) {
                    for (let row = 0; row < 8; row++) {
                        if (this.board[row][neighborCol] === pawnChar) {
                            hasNeighbor = true;
                            break;
                        }
                    }
                }
            }
            if (!hasNeighbor) {
                score -= 20;
            }
            
            for (const pawnRow of pawns) {
                if (this.isPassedPawn(pawnRow, col, player)) {
                    const rank = isWhite ? 7 - pawnRow : pawnRow;
                    score += 20 + rank * 10;
                }
            }
        }
        
        return score;
    }

    isPassedPawn(row, col, player) {
        const isWhite = player === 'white';
        const opponentPawn = isWhite ? 'p' : 'P';
        const direction = isWhite ? -1 : 1;
        
        for (let r = row + direction; r >= 0 && r < 8; r += direction) {
            for (let c = Math.max(0, col - 1); c <= Math.min(7, col + 1); c++) {
                if (this.board[r][c] === opponentPawn) {
                    return false;
                }
            }
        }
        
        return true;
    }

    getFEN() {
        let fen = '';
        
        for (let row = 0; row < 8; row++) {
            let emptyCount = 0;
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece) {
                    if (emptyCount > 0) {
                        fen += emptyCount;
                        emptyCount = 0;
                    }
                    fen += piece;
                } else {
                    emptyCount++;
                }
            }
            if (emptyCount > 0) fen += emptyCount;
            if (row < 7) fen += '/';
        }
        
        fen += ` ${this.currentPlayer.charAt(0)}`;
        
        let castling = '';
        if (this.castlingRights.whiteKingSide) castling += 'K';
        if (this.castlingRights.whiteQueenSide) castling += 'Q';
        if (this.castlingRights.blackKingSide) castling += 'k';
        if (this.castlingRights.blackQueenSide) castling += 'q';
        fen += ` ${castling || '-'}`;
        
        if (this.enPassantTarget) {
            const file = String.fromCharCode(97 + this.enPassantTarget.col);
            const rank = 8 - this.enPassantTarget.row;
            fen += ` ${file}${rank}`;
        } else {
            fen += ' -';
        }
        
        fen += ` ${this.halfMoveClock} ${this.fullMoveNumber}`;
        
        return fen;
    }
}

class AdvancedChessEngine {
    constructor(level = 5) {
        this.level = level;
        this.botConfigs = [
            { name: "Novice", level: 0, elo: 800, maxDepth: 2, maxTime: 500, description: "Learning the basics" },
            { name: "Amateur", level: 1, elo: 1200, maxDepth: 3, maxTime: 800, description: "Club beginner" },
            { name: "Club Player", level: 2, elo: 1600, maxDepth: 4, maxTime: 1200, description: "Average club player" },
            { name: "Expert", level: 3, elo: 2000, maxDepth: 5, maxTime: 1800, description: "Tournament player" },
            { name: "Master", level: 4, elo: 2400, maxDepth: 6, maxTime: 2500, description: "Master strength" },
            { name: "Grandmaster", level: 5, elo: 2800, maxDepth: 8, maxTime: 3500, description: "World-class play" }
        ];
        
        this.config = this.botConfigs[level];
        this.transpositionTable = new TranspositionTable();
        this.openingBook = new OpeningBook();
        this.killerMoves = Array(64).fill(null).map(() => []);
        this.historyTable = {};
        
        this.nodesSearched = 0;
        this.searchStartTime = 0;
        this.principalVariation = [];
        this.currentDepth = 0;
    }

    async getBestMove(game) {
        this.nodesSearched = 0;
        this.searchStartTime = performance.now();
        this.principalVariation = [];
        
        const bookMove = this.openingBook.getBookMove(game);
        if (bookMove && game.moveHistory.length < 16) {
            const moves = game.getAllValidMoves(game.currentPlayer);
            const validBookMove = moves.find(move => 
                move.from.row === bookMove.from.row && move.from.col === bookMove.from.col &&
                move.to.row === bookMove.to.row && move.to.col === bookMove.to.col
            );
            if (validBookMove) {
                return validBookMove;
            }
        }

        const moves = game.getAllValidMoves(game.currentPlayer);
        if (moves.length === 0) return null;

        let bestMove = moves[0];
        let bestScore = -Infinity;
        
        for (let depth = 1; depth <= this.config.maxDepth; depth++) {
            this.currentDepth = depth;
            
            try {
                const result = await this.searchWithTimeLimit(game, depth);
                if (result && result.move) {
                    bestMove = result.move;
                    bestScore = result.score;
                    this.principalVariation = result.pv || [];
                }
                
                const elapsed = performance.now() - this.searchStartTime;
                if (elapsed > this.config.maxTime * 0.7) break;
                
            } catch (e) {
                break;
            }
        }

        return bestMove;
    }

    async searchWithTimeLimit(game, maxDepth) {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error("Time limit exceeded"));
            }, this.config.maxTime);

            const result = this.alphaBetaSearch(game, maxDepth, -Infinity, Infinity, true, 0);
            
            clearTimeout(timeout);
            resolve(result);
        });
    }

    alphaBetaSearch(game, depth, alpha, beta, isMaximizing, ply) {
        this.nodesSearched++;
        
        if (this.nodesSearched % 4096 === 0) {
            const elapsed = performance.now() - this.searchStartTime;
            if (elapsed > this.config.maxTime) {
                throw new Error("Time limit exceeded");
            }
        }

        const positionKey = game.positionHash;
        
        const ttEntry = this.transpositionTable.probe(positionKey, depth, alpha, beta);
        let hashMove = null;
        
        if (ttEntry) {
            if (ttEntry.score !== undefined && depth <= this.currentDepth) {
                return { score: ttEntry.score, move: ttEntry.bestMove };
            }
            hashMove = ttEntry.bestMove;
        }

        if (depth === 0) {
            const score = this.quiescenceSearch(game, alpha, beta, 4);
            this.transpositionTable.store(positionKey, depth, score, 'exact', null);
            return { score, move: null };
        }

        const player = isMaximizing ? game.currentPlayer : (game.currentPlayer === 'white' ? 'black' : 'white');
        const moves = game.getAllValidMoves(player);

        if (moves.length === 0) {
            const inCheck = game.isInCheck(player);
            const score = inCheck ? (isMaximizing ? -19000 + ply : 19000 - ply) : 0;
            this.transpositionTable.store(positionKey, depth, score, 'exact', null);
            return { score, move: null };
        }

        const orderedMoves = this.orderMoves(moves, hashMove, ply);

        let bestMove = null;
        let bestScore = isMaximizing ? -Infinity : Infinity;
        let flag = 'upper';
        let pv = [];

        if (depth >= 3 && !game.isInCheck(player) && this.hasNonPawnMaterial(game, player)) {
            const nullMoveGame = game.clone();
            nullMoveGame.currentPlayer = nullMoveGame.currentPlayer === 'white' ? 'black' : 'white';
            
            const result = this.alphaBetaSearch(nullMoveGame, depth - 3, -beta, -beta + 1, !isMaximizing, ply + 1);
            if (result.score >= beta) {
                return { score: beta, move: bestMove };
            }
        }

        for (let i = 0; i < orderedMoves.length; i++) {
            const move = orderedMoves[i];
            const clonedGame = game.clone();
            
            if (clonedGame.makeMove(move.from.row, move.from.col, move.to.row, move.to.col)) {
                let score;
                
                if (i >= 4 && depth >= 3 && !move.captured && !game.isInCheck(player)) {
                    const result = this.alphaBetaSearch(clonedGame, depth - 2, -beta, -alpha, !isMaximizing, ply + 1);
                    score = -result.score;
                    
                    if (score > alpha) {
                        const fullResult = this.alphaBetaSearch(clonedGame, depth - 1, -beta, -alpha, !isMaximizing, ply + 1);
                        score = -fullResult.score;
                    }
                } else {
                    const result = this.alphaBetaSearch(clonedGame, depth - 1, -beta, -alpha, !isMaximizing, ply + 1);
                    score = -result.score;
                    
                    if (i === 0 || (score > alpha && score < beta)) {
                        pv = [move, ...(result.pv || [])];
                    }
                }
                
                if (isMaximizing) {
                    if (score > bestScore) {
                        bestScore = score;
                        bestMove = move;
                    }
                    alpha = Math.max(alpha, score);
                } else {
                    if (score < bestScore) {
                        bestScore = score;
                        bestMove = move;
                    }
                    beta = Math.min(beta, score);
                }

                if (beta <= alpha) {
                    if (!move.captured) {
                        this.addKillerMove(move, ply);
                        this.updateHistory(move, depth);
                    }
                    
                    flag = isMaximizing ? 'lower' : 'upper';
                    break;
                }
            }
        }

        if (bestScore > alpha && bestScore < beta) {
            flag = 'exact';
        }

        this.transpositionTable.store(positionKey, depth, bestScore, flag, bestMove);
        return { score: bestScore, move: bestMove, pv };
    }

    quiescenceSearch(game, alpha, beta, depth) {
        this.nodesSearched++;
        
        const standPat = game.evaluatePosition();
        
        if (standPat >= beta) return beta;
        if (standPat > alpha) alpha = standPat;
        
        if (depth <= 0) return standPat;

        const moves = game.getAllValidMoves(game.currentPlayer)
            .filter(move => move.captured || this.isCheckingMove(game, move))
            .sort((a, b) => this.scoreCaptureMove(b) - this.scoreCaptureMove(a));

        for (const move of moves) {
            const clonedGame = game.clone();
            if (clonedGame.makeMove(move.from.row, move.from.col, move.to.row, move.to.col)) {
                const score = -this.quiescenceSearch(clonedGame, -beta, -alpha, depth - 1);
                
                if (score >= beta) return beta;
                if (score > alpha) alpha = score;
            }
        }

        return alpha;
    }

    isCheckingMove(game, move) {
        const clonedGame = game.clone();
        if (clonedGame.makeMove(move.from.row, move.from.col, move.to.row, move.to.col)) {
            return clonedGame.isInCheck(clonedGame.currentPlayer);
        }
        return false;
    }

    scoreCaptureMove(move) {
        if (!move.captured) return 0;
        const victimValue = { 'p': 100, 'n': 320, 'b': 330, 'r': 500, 'q': 900, 'k': 0 };
        const attackerValue = { 'p': 100, 'n': 320, 'b': 330, 'r': 500, 'q': 900, 'k': 0 };
        return (victimValue[move.captured.toLowerCase()] || 0) - (attackerValue[move.piece.toLowerCase()] || 0);
    }

    hasNonPawnMaterial(game, player) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = game.board[row][col];
                if (piece && game.isPlayerPiece(piece, player) && 
                    piece.toLowerCase() !== 'p' && piece.toLowerCase() !== 'k') {
                    return true;
                }
            }
        }
        return false;
    }

    orderMoves(moves, hashMove, ply) {
        return moves.sort((a, b) => {
            const scoreA = this.scoreMove(a, hashMove, ply);
            const scoreB = this.scoreMove(b, hashMove, ply);
            return scoreB - scoreA;
        });
    }

    scoreMove(move, hashMove, ply) {
        let score = 0;
        
        if (hashMove && this.movesEqual(move, hashMove)) {
            return 1000000;
        }
        
        if (move.captured) {
            const victimValue = { 'p': 100, 'n': 320, 'b': 330, 'r': 500, 'q': 900, 'k': 0 };
            const attackerValue = { 'p': 100, 'n': 320, 'b': 330, 'r': 500, 'q': 900, 'k': 0 };
            score += 10000 + (victimValue[move.captured.toLowerCase()] || 0) - (attackerValue[move.piece.toLowerCase()] || 0);
        }
        
        if (ply < this.killerMoves.length) {
            for (const killer of this.killerMoves[ply]) {
                if (killer && this.movesEqual(move, killer)) {
                    score += 9000;
                    break;
                }
            }
        }
        
        const moveKey = this.getMoveKey(move);
        score += this.historyTable[moveKey] || 0;
        
        const centerDistance = Math.abs(move.to.row - 3.5) + Math.abs(move.to.col - 3.5);
        score += (7 - centerDistance) * 5;
        
        return score;
    }

    addKillerMove(move, ply) {
        if (ply >= this.killerMoves.length) return;
        
        const killers = this.killerMoves[ply];
        if (!killers.some(killer => killer && this.movesEqual(move, killer))) {
            killers.unshift(move);
            if (killers.length > 2) killers.pop();
        }
    }

    updateHistory(move, depth) {
        const moveKey = this.getMoveKey(move);
        this.historyTable[moveKey] = (this.historyTable[moveKey] || 0) + depth * depth;
    }

    getMoveKey(move) {
        return `${move.from.row},${move.from.col}-${move.to.row},${move.to.col}`;
    }

    movesEqual(move1, move2) {
        return move1.from.row === move2.from.row &&
               move1.from.col === move2.from.col &&
               move1.to.row === move2.to.row &&
               move1.to.col === move2.to.col;
    }

    getPerformanceStats() {
        const searchTime = performance.now() - this.searchStartTime;
        const nps = searchTime > 0 ? Math.round(this.nodesSearched / (searchTime / 1000)) : 0;
        
        return {
            nodesSearched: this.nodesSearched,
            searchTime: Math.round(searchTime),
            nodesPerSecond: nps,
            cacheHitRate: this.transpositionTable.stores > 0 ? 
                Math.round((this.transpositionTable.hits / this.transpositionTable.stores) * 100) : 0,
            principalVariation: this.principalVariation,
            depth: this.currentDepth
        };
    }

    clear() {
        this.transpositionTable.clear();
        this.killerMoves = Array(64).fill(null).map(() => []);
        this.historyTable = {};
    }
}

class PremiumChessUI {
    constructor() {
        this.game = new ChessGame();
        this.engine = new AdvancedChessEngine(5);
        this.openingBook = new OpeningBook();
        this.selectedSquare = null;
        this.playerColor = 'white';
        this.analysisMode = false;
        this.animationsEnabled = true;
        this.isProcessingMove = false;
        this.gameStartTime = null;
        this.moveStartTime = null;
        this.currentTheme = 'classic';
        
        this.capturedPieces = { white: [], black: [] };
        
        this.pieceSymbols = {
            'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
            'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟'
        };

        this.visualThemes = {
            'classic': {
                name: 'Classic Wood',
                lightSquare: '#F0D9B5',
                darkSquare: '#B58863',
                borderColor: '#8B4513',
                description: 'Traditional wooden chess set'
            },
            'marble': {
                name: 'Luxury Marble',
                lightSquare: '#FFFFFF',
                darkSquare: '#2C2C2C',
                borderColor: '#DAA520',
                description: 'Premium marble with gold accents'
            },
            'modern': {
                name: 'Modern Minimal',
                lightSquare: '#E8E8E8',
                darkSquare: '#4A4A4A',
                borderColor: '#1A1A1A',
                description: 'Clean contemporary design'
            },
            'royal': {
                name: 'Royal Purple',
                lightSquare: '#E6E6FA',
                darkSquare: '#4B0082',
                borderColor: '#FFD700',
                description: 'Elegant royal theme'
            }
        };

        this.initializeUI();
    }

    async initializeUI() {
        // Get all DOM elements
        this.boardElement = document.getElementById('chessboard');
        this.loadingScreen = document.getElementById('loadingScreen');
        this.themeSelector = document.getElementById('themeSelector');
        
        // Control elements
        this.newGameBtn = document.getElementById('newGameBtn');
        this.undoBtn = document.getElementById('undoBtn');
        this.analysisBtn = document.getElementById('analysisBtn');
        this.hintBtn = document.getElementById('hintBtn');
        this.evaluateBtn = document.getElementById('evaluateBtn');
        this.resignBtn = document.getElementById('resignBtn');
        
        // Setting elements
        this.botSelect = document.getElementById('botSelect');
        this.colorSelect = document.getElementById('colorSelect');
        this.showAnalysisCheckbox = document.getElementById('showAnalysis');
        this.animationsEnabledCheckbox = document.getElementById('animationsEnabled');
        
        // Display elements
        this.botNameElement = document.getElementById('botName');
        this.botRatingElement = document.getElementById('botRating');
        this.currentTurnElement = document.getElementById('currentTurn');
        this.gameStatusElement = document.getElementById('gameStatus');
        this.materialBalanceElement = document.getElementById('materialBalance');
        this.gamePhaseElement = document.getElementById('gamePhase');
        this.moveHistoryElement = document.getElementById('moveHistory');
        this.thinkingIndicator = document.getElementById('thinkingIndicator');
        this.moveTimer = document.getElementById('moveTimer');
        this.playerStatusElement = document.getElementById('playerStatus');
        this.capturedWhiteElement = document.getElementById('capturedWhite');
        this.capturedBlackElement = document.getElementById('capturedBlack');
        
        // Analysis panel elements
        this.analysisPanel = document.getElementById('analysisPanel');
        this.evalBar = document.getElementById('evalBar');
        this.evalBarFill = document.getElementById('evalBarFill');
        this.evalScore = document.getElementById('evalScore');
        this.searchDepthElement = document.getElementById('searchDepth');
        this.nodesPerSecondElement = document.getElementById('nodesPerSecond');
        this.searchTimeElement = document.getElementById('searchTime');
        this.principalVariationElement = document.getElementById('principalVariation');
        this.pvMovesElement = document.getElementById('pvMoves');
        this.openingInfoElement = document.getElementById('openingInfo');
        this.openingNameElement = document.getElementById('openingName');
        
        // Modal elements
        this.gameResultModal = document.getElementById('gameResultModal');
        this.gameResultTitle = document.getElementById('gameResultTitle');
        this.gameResultMessage = document.getElementById('gameResultMessage');
        this.resultIcon = document.getElementById('resultIcon');
        this.totalMovesElement = document.getElementById('totalMoves');
        this.gameDurationElement = document.getElementById('gameDuration');
        this.gameAccuracyElement = document.getElementById('gameAccuracy');
        this.playAgainBtn = document.getElementById('playAgainBtn');
        this.reviewGameBtn = document.getElementById('reviewGameBtn');
        this.closeModalBtn = document.getElementById('closeModalBtn');
        this.exportPgnBtn = document.getElementById('exportPgnBtn');
        this.copyFenBtn = document.getElementById('copyFenBtn');
        
        // Promotion modal
        this.promotionModal = document.getElementById('promotionModal');
        this.promotionPieces = document.getElementById('promotionPieces');
        
        this.bindEvents();
        
        // Show loading screen with premium animation
        this.showLoadingScreen();
        await this.hideLoadingScreen();
        
        this.renderBoard();
        this.updateUI();
        this.updateAnalysisPanel();
    }

    showLoadingScreen() {
        this.loadingScreen.classList.remove('hidden');
        
        // Animate progress bar
        setTimeout(() => {
            const progressBar = document.querySelector('.loading-progress-bar');
            if (progressBar) {
                progressBar.style.width = '100%';
            }
        }, 500);
    }

    async hideLoadingScreen() {
        return new Promise(resolve => {
            setTimeout(() => {
                this.loadingScreen.classList.add('hidden');
                resolve();
            }, 3500); // Longer loading for premium effect
        });
    }

    bindEvents() {
        this.newGameBtn.addEventListener('click', () => this.startNewGame());
        this.undoBtn.addEventListener('click', () => this.undoLastMove());
        this.analysisBtn.addEventListener('click', () => this.toggleAnalysisMode());
        this.hintBtn.addEventListener('click', () => this.showHint());
        this.evaluateBtn.addEventListener('click', () => this.evaluatePosition());
        this.resignBtn.addEventListener('click', () => this.resign());
        
        this.botSelect.addEventListener('change', () => this.changeBotLevel());
        this.colorSelect.addEventListener('change', () => this.changePlayerColor());
        this.showAnalysisCheckbox.addEventListener('change', () => this.toggleRealTimeAnalysis());
        this.animationsEnabledCheckbox.addEventListener('change', () => this.toggleAnimations());
        
        // Theme selector events
        this.themeSelector.addEventListener('click', (e) => {
            const themeOption = e.target.closest('.theme-option');
            if (themeOption) {
                this.changeTheme(themeOption.dataset.theme);
            }
        });
        
        this.playAgainBtn.addEventListener('click', () => this.startNewGame());
        this.reviewGameBtn.addEventListener('click', () => this.reviewGame());
        this.closeModalBtn.addEventListener('click', () => this.closeModal());
        this.exportPgnBtn.addEventListener('click', () => this.exportPGN());
        this.copyFenBtn.addEventListener('click', () => this.copyFEN());
        
        // Modal backdrop clicks
        this.gameResultModal.addEventListener('click', (e) => {
            if (e.target === this.gameResultModal) this.closeModal();
        });
        
        this.promotionModal.addEventListener('click', (e) => {
            if (e.target === this.promotionModal) return;
        });
        
        // Promotion piece selection
        this.promotionPieces.addEventListener('click', (e) => {
            if (e.target.classList.contains('promotion-piece')) {
                this.handlePromotion(e.target.dataset.piece);
            }
        });
    }

    changeTheme(themeName) {
        if (!this.visualThemes[themeName]) return;
        
        this.currentTheme = themeName;
        
        // Update active theme option
        const themeOptions = this.themeSelector.querySelectorAll('.theme-option');
        themeOptions.forEach(option => {
            option.classList.toggle('active', option.dataset.theme === themeName);
        });
        
        // Update board theme
        this.boardElement.setAttribute('data-theme', themeName);
        
        // Update border color
        const theme = this.visualThemes[themeName];
        this.boardElement.style.borderColor = theme.borderColor;
        
        // Add theme transition effect
        this.addThemeTransitionEffect();
    }

    addThemeTransitionEffect() {
        const squares = this.boardElement.querySelectorAll('.square');
        squares.forEach((square, index) => {
            setTimeout(() => {
                square.style.transform = 'scale(1.05)';
                setTimeout(() => {
                    square.style.transform = '';
                }, 150);
            }, index * 10);
        });
    }

    renderBoard() {
        this.boardElement.innerHTML = '';
        this.boardElement.setAttribute('data-theme', this.currentTheme);
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'square--light' : 'square--dark'}`;
                square.dataset.row = row;
                square.dataset.col = col;

                // Add piece
                const piece = this.game.board[row][col];
                if (piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.className = 'piece';
                    pieceElement.textContent = this.pieceSymbols[piece];
                    square.appendChild(pieceElement);
                    square.classList.add('square--has-piece');
                }

                // Add premium hover effects
                square.addEventListener('mouseenter', () => {
                    if (this.animationsEnabled) {
                        this.addSquareParticleEffect(square);
                    }
                });

                // Add click handler
                square.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.onSquareClick(parseInt(square.dataset.row), parseInt(square.dataset.col));
                });

                this.boardElement.appendChild(square);
            }
        }

        this.updateBoardHighlights();
    }

    addSquareParticleEffect(square) {
        if (!this.animationsEnabled) return;
        
        const particle = document.createElement('div');
        particle.style.position = 'absolute';
        particle.style.width = '4px';
        particle.style.height = '4px';
        particle.style.background = 'var(--color-primary)';
        particle.style.borderRadius = '50%';
        particle.style.pointerEvents = 'none';
        particle.style.zIndex = '5';
        particle.style.opacity = '0.8';
        
        const rect = square.getBoundingClientRect();
        particle.style.left = (rect.left + Math.random() * rect.width) + 'px';
        particle.style.top = (rect.top + Math.random() * rect.height) + 'px';
        
        document.body.appendChild(particle);
        
        // Animate particle
        particle.animate([
            { transform: 'translateY(0px) scale(1)', opacity: 0.8 },
            { transform: 'translateY(-20px) scale(0)', opacity: 0 }
        ], {
            duration: 800,
            easing: 'ease-out'
        }).onfinish = () => {
            particle.remove();
        };
    }

    updateBoardHighlights() {
        const squares = this.boardElement.querySelectorAll('.square');
        squares.forEach(square => {
            square.classList.remove('square--selected', 'square--last-move', 'square--legal-move', 'square--check');
        });

        // Highlight selected square
        if (this.selectedSquare) {
            const selectedElement = this.getSquareElement(this.selectedSquare.row, this.selectedSquare.col);
            if (selectedElement) {
                selectedElement.classList.add('square--selected');

                const validMoves = this.game.getValidMoves(this.selectedSquare.row, this.selectedSquare.col);
                validMoves.forEach(move => {
                    const moveElement = this.getSquareElement(move.row, move.col);
                    if (moveElement) {
                        moveElement.classList.add('square--legal-move');
                    }
                });
            }
        }

        // Highlight last move
        if (this.game.lastMove) {
            const fromElement = this.getSquareElement(this.game.lastMove.from.row, this.game.lastMove.from.col);
            const toElement = this.getSquareElement(this.game.lastMove.to.row, this.game.lastMove.to.col);
            if (fromElement) fromElement.classList.add('square--last-move');
            if (toElement) toElement.classList.add('square--last-move');
        }

        // Highlight check
        if (this.game.gameState === 'check') {
            const kingPos = this.game.findKing(this.game.currentPlayer);
            if (kingPos) {
                const kingElement = this.getSquareElement(kingPos.row, kingPos.col);
                if (kingElement) {
                    kingElement.classList.add('square--check');
                }
            }
        }
    }

    getSquareElement(row, col) {
        return this.boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    }

    async onSquareClick(row, col) {
        if (this.isProcessingMove || (this.game.gameState !== 'playing' && this.game.gameState !== 'check')) {
            return;
        }

        if (this.game.currentPlayer !== this.playerColor) {
            return;
        }

        const piece = this.game.board[row][col];

        if (this.selectedSquare) {
            if (this.selectedSquare.row === row && this.selectedSquare.col === col) {
                this.selectedSquare = null;
                this.addDeselectionEffect(row, col);
            } else {
                // Check if pawn promotion is needed
                const movingPiece = this.game.board[this.selectedSquare.row][this.selectedSquare.col];
                const needsPromotion = movingPiece && movingPiece.toLowerCase() === 'p' && 
                    ((this.playerColor === 'white' && row === 0) || (this.playerColor === 'black' && row === 7));
                
                if (needsPromotion) {
                    this.pendingMove = { from: this.selectedSquare, to: { row, col } };
                    this.promotionModal.classList.remove('hidden');
                    return;
                }
                
                const success = this.game.makeMove(this.selectedSquare.row, this.selectedSquare.col, row, col);
                this.selectedSquare = null;
                
                if (success) {
                    this.updateCapturedPieces();
                    await this.animateMove(this.game.lastMove);
                    this.renderBoard();
                    this.updateUI();
                    this.updateMoveHistory();
                    this.updateAnalysisPanel();
                    
                    if (this.game.gameState === 'checkmate' || this.game.gameState === 'stalemate') {
                        this.showGameResult();
                    } else {
                        setTimeout(() => this.makeBotMove(), 300);
                    }
                }
            }
        } else {
            if (piece && this.game.isPlayerPiece(piece, this.playerColor)) {
                this.selectedSquare = { row, col };
                this.addSelectionEffect(row, col);
            }
        }

        this.updateBoardHighlights();
    }

    addSelectionEffect(row, col) {
        if (!this.animationsEnabled) return;
        
        const square = this.getSquareElement(row, col);
        if (!square) return;
        
        // Add ripple effect
        const ripple = document.createElement('div');
        ripple.style.position = 'absolute';
        ripple.style.top = '50%';
        ripple.style.left = '50%';
        ripple.style.width = '0px';
        ripple.style.height = '0px';
        ripple.style.background = 'rgba(var(--color-teal-500-rgb), 0.3)';
        ripple.style.borderRadius = '50%';
        ripple.style.transform = 'translate(-50%, -50%)';
        ripple.style.pointerEvents = 'none';
        ripple.style.zIndex = '3';
        
        square.appendChild(ripple);
        
        ripple.animate([
            { width: '0px', height: '0px', opacity: 0.8 },
            { width: '100px', height: '100px', opacity: 0 }
        ], {
            duration: 600,
            easing: 'ease-out'
        }).onfinish = () => {
            ripple.remove();
        };
    }

    addDeselectionEffect(row, col) {
        if (!this.animationsEnabled) return;
        
        const square = this.getSquareElement(row, col);
        if (!square) return;
        
        square.animate([
            { transform: 'scale(1.1)', boxShadow: '0 0 20px rgba(var(--color-primary-rgb), 0.5)' },
            { transform: 'scale(1)', boxShadow: 'none' }
        ], {
            duration: 300,
            easing: 'ease-out'
        });
    }

    handlePromotion(pieceType) {
        this.promotionModal.classList.add('hidden');
        
        if (this.pendingMove) {
            const promotedPiece = this.playerColor === 'white' ? pieceType.toUpperCase() : pieceType.toLowerCase();
            const success = this.game.makeMove(
                this.pendingMove.from.row, 
                this.pendingMove.from.col, 
                this.pendingMove.to.row, 
                this.pendingMove.to.col, 
                promotedPiece
            );
            
            if (success) {
                this.updateCapturedPieces();
                this.renderBoard();
                this.updateUI();
                this.updateMoveHistory();
                this.updateAnalysisPanel();
                
                if (this.game.gameState === 'checkmate' || this.game.gameState === 'stalemate') {
                    this.showGameResult();
                } else {
                    setTimeout(() => this.makeBotMove(), 300);
                }
            }
            
            this.pendingMove = null;
        }
    }

    async makeBotMove() {
        if (this.isProcessingMove || 
            this.game.currentPlayer === this.playerColor || 
            this.game.gameState === 'checkmate' || 
            this.game.gameState === 'stalemate') {
            return;
        }

        this.isProcessingMove = true;
        this.showBotThinking(true);
        this.moveStartTime = performance.now();

        try {
            const bestMove = await this.engine.getBestMove(this.game);
            
            if (bestMove) {
                const success = this.game.makeMove(bestMove.from.row, bestMove.from.col, bestMove.to.row, bestMove.to.col);
                
                if (success) {
                    this.updateCapturedPieces();
                    await this.animateMove(this.game.lastMove);
                    this.renderBoard();
                    this.updateUI();
                    this.updateMoveHistory();
                    this.updateAnalysisPanel();
                    
                    if (this.game.gameState === 'checkmate' || this.game.gameState === 'stalemate') {
                        this.showGameResult();
                    }
                }
            }
        } catch (error) {
            console.error('Engine error:', error);
        } finally {
            this.showBotThinking(false);
            this.isProcessingMove = false;
        }
    }

    async animateMove(move) {
        if (!this.animationsEnabled || !move) return;
        
        const fromElement = this.getSquareElement(move.from.row, move.from.col);
        const toElement = this.getSquareElement(move.to.row, move.to.col);
        
        if (fromElement && toElement) {
            const piece = fromElement.querySelector('.piece');
            if (piece) {
                piece.classList.add('piece--moving');
                
                // Special animation for knight moves
                const movingPiece = this.game.board[move.to.row][move.to.col];
                if (movingPiece && movingPiece.toLowerCase() === 'n') {
                    piece.classList.add('piece--knight-moving');
                }
                
                // Add premium particle trail
                this.addMoveParticleTrail(fromElement, toElement);
                
                return new Promise(resolve => {
                    setTimeout(() => {
                        piece.classList.remove('piece--moving', 'piece--knight-moving');
                        resolve();
                    }, 400);
                });
            }
        }
    }

    addMoveParticleTrail(fromElement, toElement) {
        if (!this.animationsEnabled) return;
        
        const fromRect = fromElement.getBoundingClientRect();
        const toRect = toElement.getBoundingClientRect();
        
        const startX = fromRect.left + fromRect.width / 2;
        const startY = fromRect.top + fromRect.height / 2;
        const endX = toRect.left + toRect.width / 2;
        const endY = toRect.top + toRect.height / 2;
        
        // Create multiple particles for trail effect
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                const particle = document.createElement('div');
                particle.style.position = 'fixed';
                particle.style.left = startX + 'px';
                particle.style.top = startY + 'px';
                particle.style.width = '6px';
                particle.style.height = '6px';
                particle.style.background = 'var(--color-primary)';
                particle.style.borderRadius = '50%';
                particle.style.pointerEvents = 'none';
                particle.style.zIndex = '1000';
                particle.style.boxShadow = '0 0 10px var(--color-primary)';
                
                document.body.appendChild(particle);
                
                particle.animate([
                    { 
                        left: startX + 'px', 
                        top: startY + 'px', 
                        opacity: 1, 
                        transform: 'scale(1)' 
                    },
                    { 
                        left: endX + 'px', 
                        top: endY + 'px', 
                        opacity: 0, 
                        transform: 'scale(0.3)' 
                    }
                ], {
                    duration: 800,
                    easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                }).onfinish = () => {
                    particle.remove();
                };
            }, i * 50);
        }
    }

    showBotThinking(thinking) {
        if (thinking) {
            this.thinkingIndicator.classList.remove('hidden');
            this.updateMoveTimer();
        } else {
            this.thinkingIndicator.classList.add('hidden');
        }
    }

    updateMoveTimer() {
        if (!this.moveStartTime) return;
        
        const updateTimer = () => {
            if (this.isProcessingMove) {
                const elapsed = Math.floor((performance.now() - this.moveStartTime) / 1000);
                const minutes = Math.floor(elapsed / 60);
                const seconds = elapsed % 60;
                this.moveTimer.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
                requestAnimationFrame(updateTimer);
            }
        };
        
        requestAnimationFrame(updateTimer);
    }

    updateCapturedPieces() {
        const lastMove = this.game.moveHistory[this.game.moveHistory.length - 1];
        if (lastMove && lastMove.captured) {
            const capturedPiece = lastMove.captured;
            const isWhiteCaptured = this.game.isPieceWhite(capturedPiece);
            
            if (isWhiteCaptured) {
                this.capturedPieces.white.push(capturedPiece);
            } else {
                this.capturedPieces.black.push(capturedPiece);
            }
            
            this.renderCapturedPieces();
        }
    }

    renderCapturedPieces() {
        this.capturedWhiteElement.innerHTML = '';
        this.capturedBlackElement.innerHTML = '';
        
        for (const piece of this.capturedPieces.white) {
            const pieceElement = document.createElement('span');
            pieceElement.className = 'captured-piece';
            pieceElement.textContent = this.pieceSymbols[piece];
            this.capturedWhiteElement.appendChild(pieceElement);
        }
        
        for (const piece of this.capturedPieces.black) {
            const pieceElement = document.createElement('span');
            pieceElement.className = 'captured-piece';
            pieceElement.textContent = this.pieceSymbols[piece];
            this.capturedBlackElement.appendChild(pieceElement);
        }
    }

    updateUI() {
        // Update turn and status
        this.currentTurnElement.textContent = this.game.currentPlayer === 'white' ? 'White to move' : 'Black to move';
        
        let statusText = '';
        let statusClass = 'status--info';
        
        switch (this.game.gameState) {
            case 'playing':
                statusText = 'In Progress';
                statusClass = 'status--success';
                break;
            case 'check':
                statusText = 'Check!';
                statusClass = 'status--warning';
                break;
            case 'checkmate':
                const winner = this.game.currentPlayer === 'white' ? 'Black' : 'White';
                statusText = `Checkmate - ${winner} wins!`;
                statusClass = 'status--error';
                break;
            case 'stalemate':
                statusText = 'Stalemate - Draw';
                statusClass = 'status--info';
                break;
            case 'draw':
                statusText = '50-move rule - Draw';
                statusClass = 'status--info';
                break;
        }
        
        this.gameStatusElement.textContent = statusText;
        this.gameStatusElement.className = `status ${statusClass}`;

        // Update material balance
        const balance = this.calculateMaterialBalance();
        this.materialBalanceElement.textContent = balance === 0 ? 'Balanced' : 
            (balance > 0 ? `White +${balance}` : `Black +${Math.abs(balance)}`);

        // Update game phase
        const phase = this.game.getGamePhase();
        this.gamePhaseElement.textContent = phase.charAt(0).toUpperCase() + phase.slice(1);

        // Update player status
        if (this.game.currentPlayer === this.playerColor && !this.isProcessingMove) {
            this.playerStatusElement.innerHTML = '<span class="status status--success">Your turn</span>';
        } else {
            this.playerStatusElement.innerHTML = '';
        }

        // Update buttons
        this.resignBtn.disabled = this.game.gameState !== 'playing' && this.game.gameState !== 'check';
        this.undoBtn.disabled = this.game.moveHistory.length === 0 || this.isProcessingMove;

        // Update opening name
        const openingName = this.openingBook.getOpeningName(this.game);
        if (openingName) {
            this.openingNameElement.textContent = openingName;
            this.openingInfoElement.style.display = 'block';
        } else {
            this.openingInfoElement.style.display = 'none';
        }
    }

    calculateMaterialBalance() {
        let balance = 0;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.game.board[row][col];
                if (piece && piece.toLowerCase() !== 'k') {
                    const value = this.game.pieceValues[piece] / 100;
                    balance += this.game.isPieceWhite(piece) ? value : -value;
                }
            }
        }
        return balance;
    }

    updateAnalysisPanel() {
        if (!this.showAnalysisCheckbox.checked) return;
        
        const evaluation = this.game.evaluatePosition();
        const normalizedEval = Math.max(-10, Math.min(10, evaluation / 100));
        
        // Update evaluation bar with smooth animation
        const barPercentage = 50 + (normalizedEval * 4);
        this.evalBarFill.style.width = `${Math.max(10, Math.min(90, barPercentage))}%`;
        
        // Update evaluation score
        const evalText = normalizedEval > 0 ? `+${normalizedEval.toFixed(2)}` : normalizedEval.toFixed(2);
        this.evalScore.textContent = evalText;
        
        // Update engine stats
        const stats = this.engine.getPerformanceStats();
        this.searchDepthElement.textContent = stats.depth || '-';
        this.nodesPerSecondElement.textContent = stats.nodesPerSecond.toLocaleString();
        this.searchTimeElement.textContent = `${stats.searchTime}ms`;
        
        // Update principal variation
        if (stats.principalVariation && stats.principalVariation.length > 0) {
            const pvText = stats.principalVariation.slice(0, 5).map(move => this.formatMove(move)).join(' ');
            this.pvMovesElement.textContent = pvText;
        } else {
            this.pvMovesElement.textContent = 'Analyzing...';
        }
    }

    updateMoveHistory() {
        if (this.game.moveHistory.length === 0) {
            this.moveHistoryElement.innerHTML = '<p class="move-history__empty">Game ready to start</p>';
            return;
        }

        let html = '';
        for (let i = 0; i < this.game.moveHistory.length; i += 2) {
            const moveNumber = Math.floor(i / 2) + 1;
            const whiteMove = this.game.moveHistory[i];
            const blackMove = this.game.moveHistory[i + 1];

            html += `<div class="move-pair">`;
            html += `<span class="move-number">${moveNumber}.</span>`;
            html += `<span class="move move--white">${this.formatMove(whiteMove)}</span>`;
            if (blackMove) {
                html += `<span class="move move--black">${this.formatMove(blackMove)}</span>`;
            }
            html += `</div>`;
        }

        this.moveHistoryElement.innerHTML = html;
        this.moveHistoryElement.scrollTop = this.moveHistoryElement.scrollHeight;
    }

    formatMove(move) {
        if (!move) return '';
        
        const piece = move.piece.toLowerCase();
        const fromFile = String.fromCharCode(97 + move.from.col);
        const fromRank = 8 - move.from.row;
        const toFile = String.fromCharCode(97 + move.to.col);
        const toRank = 8 - move.to.row;

        let notation = '';
        
        if (move.castling) {
            notation = move.castling === 'kingside' ? 'O-O' : 'O-O-O';
        } else {
            if (piece !== 'p') {
                notation += piece.toUpperCase();
            }
            
            if (move.captured) {
                if (piece === 'p') {
                    notation += fromFile;
                }
                notation += 'x';
            }
            
            notation += toFile + toRank;
            
            if (move.promotion) {
                notation += '=' + move.promotion.toUpperCase();
            }
        }

        return notation;
    }

    startNewGame() {
        this.game = new ChessGame();
        this.engine.clear();
        this.selectedSquare = null;
        this.isProcessingMove = false;
        this.gameStartTime = performance.now();
        this.capturedPieces = { white: [], black: [] };
        
        this.renderBoard();
        this.renderCapturedPieces();
        this.updateUI();
        this.updateMoveHistory();
        this.updateAnalysisPanel();
        this.closeModal();

        if (this.playerColor === 'black') {
            setTimeout(() => this.makeBotMove(), 500);
        }
    }

    undoLastMove() {
        if (this.game.moveHistory.length >= 2) {
            this.capturedPieces = { white: [], black: [] };
            this.game.moveHistory.splice(-2);
            this.reconstructGameFromHistory();
        }
    }

    reconstructGameFromHistory() {
        const history = [...this.game.moveHistory];
        this.game = new ChessGame();
        
        for (const move of history) {
            this.game.makeMove(move.from.row, move.from.col, move.to.row, move.to.col, move.promotion);
            if (move.captured) {
                const isWhiteCaptured = this.game.isPieceWhite(move.captured);
                if (isWhiteCaptured) {
                    this.capturedPieces.white.push(move.captured);
                } else {
                    this.capturedPieces.black.push(move.captured);
                }
            }
        }
        
        this.renderBoard();
        this.renderCapturedPieces();
        this.updateUI();
        this.updateMoveHistory();
        this.updateAnalysisPanel();
    }

    toggleAnalysisMode() {
        this.analysisMode = !this.analysisMode;
        this.analysisBtn.textContent = this.analysisMode ? '🔍 Exit Analysis' : '🧠 Analysis';
        this.analysisBtn.className = this.analysisMode ? 
            'btn btn--primary btn--sm analysis-active' : 'btn btn--primary btn--sm';
    }

    async showHint() {
        if (this.game.currentPlayer !== this.playerColor) return;
        
        this.hintBtn.disabled = true;
        this.hintBtn.innerHTML = '<span class="btn-icon">⏳</span>Analyzing...';
        
        try {
            const bestMove = await this.engine.getBestMove(this.game);
            if (bestMove) {
                const fromElement = this.getSquareElement(bestMove.from.row, bestMove.from.col);
                const toElement = this.getSquareElement(bestMove.to.row, bestMove.to.col);
                
                if (fromElement && toElement) {
                    // Premium hint animation
                    fromElement.animate([
                        { boxShadow: '0 0 0 rgba(var(--color-primary-rgb), 0)' },
                        { boxShadow: '0 0 30px rgba(var(--color-primary-rgb), 1)' },
                        { boxShadow: '0 0 0 rgba(var(--color-primary-rgb), 0)' }
                    ], {
                        duration: 1000,
                        iterations: 3
                    });
                    
                    toElement.animate([
                        { boxShadow: '0 0 0 rgba(var(--color-success-rgb), 0)' },
                        { boxShadow: '0 0 30px rgba(var(--color-success-rgb), 1)' },
                        { boxShadow: '0 0 0 rgba(var(--color-success-rgb), 0)' }
                    ], {
                        duration: 1000,
                        iterations: 3,
                        delay: 300
                    });
                }
            }
        } catch (error) {
            console.error('Hint error:', error);
        } finally {
            this.hintBtn.disabled = false;
            this.hintBtn.innerHTML = '<span class="btn-icon">💡</span>Hint';
        }
    }

    evaluatePosition() {
        const evaluation = this.game.evaluatePosition();
        const evalText = evaluation > 0 ? `+${(evaluation/100).toFixed(2)}` : `${(evaluation/100).toFixed(2)}`;
        
        // Show premium evaluation modal
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal__backdrop"></div>
            <div class="modal__content premium-modal">
                <div class="modal__header">
                    <h2>Position Evaluation</h2>
                    <div class="header-decoration"></div>
                </div>
                <div class="modal__body">
                    <div class="evaluation-result">
                        <div class="eval-number">${evalText}</div>
                        <div class="eval-description">
                            ${evaluation > 0.5 ? 'White has a significant advantage' : 
                              evaluation < -0.5 ? 'Black has a significant advantage' : 
                              'Position is roughly equal'}
                        </div>
                    </div>
                </div>
                <div class="modal__actions">
                    <button class="btn btn--primary" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        setTimeout(() => modal.remove(), 5000); // Auto-remove after 5 seconds
    }

    resign() {
        const winner = this.playerColor === 'white' ? 'Black' : 'White';
        this.showGameResult(`${winner} wins by resignation!`);
    }

    changeBotLevel() {
        const level = parseInt(this.botSelect.value);
        this.engine = new AdvancedChessEngine(level);
        
        const config = this.engine.config;
        this.botNameElement.textContent = config.name;
        this.botRatingElement.textContent = `ELO: ${config.elo}`;
    }

    changePlayerColor() {
        this.playerColor = this.colorSelect.value;
        this.startNewGame();
    }

    toggleRealTimeAnalysis() {
        if (this.showAnalysisCheckbox.checked) {
            this.updateAnalysisPanel();
        }
    }

    toggleAnimations() {
        this.animationsEnabled = this.animationsEnabledCheckbox.checked;
    }

    showGameResult(customMessage = null) {
        let title = 'Game Over';
        let message = customMessage;
        let icon = '🏁';

        if (!customMessage) {
            switch (this.game.gameState) {
                case 'checkmate':
                    const winner = this.game.currentPlayer === 'white' ? 'Black' : 'White';
                    title = 'Checkmate!';
                    message = `${winner} wins the game!`;
                    icon = winner === 'White' ? '👑' : '🤖';
                    break;
                case 'stalemate':
                    title = 'Stalemate!';
                    message = 'The game ends in a draw.';
                    icon = '🤝';
                    break;
                case 'draw':
                    title = 'Draw!';
                    message = 'The game ends in a draw by the 50-move rule.';
                    icon = '🤝';
                    break;
            }
        }

        this.gameResultTitle.textContent = title;
        this.gameResultMessage.textContent = message;
        this.resultIcon.textContent = icon;
        
        // Update game stats
        const gameDuration = this.gameStartTime ? 
            Math.floor((performance.now() - this.gameStartTime) / 1000) : 0;
        const minutes = Math.floor(gameDuration / 60);
        const seconds = gameDuration % 60;
        
        this.totalMovesElement.textContent = this.game.moveHistory.length;
        this.gameDurationElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        this.gameAccuracyElement.textContent = 'N/A';
        
        this.gameResultModal.classList.remove('hidden');
    }

    reviewGame() {
        this.closeModal();
        this.toggleAnalysisMode();
    }

    closeModal() {
        this.gameResultModal.classList.add('hidden');
        this.promotionModal.classList.add('hidden');
    }

    exportPGN() {
        let pgn = '[Event "Premium Chess Arena"]\n';
        pgn += '[Site "Browser"]\n';
        pgn += `[Date "${new Date().toISOString().split('T')[0]}"]\n`;
        pgn += '[Round "1"]\n';
        pgn += `[White "${this.playerColor === 'white' ? 'Human' : this.engine.config.name}"]\n`;
        pgn += `[Black "${this.playerColor === 'black' ? 'Human' : this.engine.config.name}"]\n`;
        
        let result = '*';
        if (this.game.gameState === 'checkmate') {
            result = this.game.currentPlayer === 'white' ? '0-1' : '1-0';
        } else if (this.game.gameState === 'stalemate' || this.game.gameState === 'draw') {
            result = '1/2-1/2';
        }
        pgn += `[Result "${result}"]\n\n`;
        
        for (let i = 0; i < this.game.moveHistory.length; i += 2) {
            const moveNumber = Math.floor(i / 2) + 1;
            pgn += `${moveNumber}. ${this.formatMove(this.game.moveHistory[i])}`;
            if (this.game.moveHistory[i + 1]) {
                pgn += ` ${this.formatMove(this.game.moveHistory[i + 1])}`;
            }
            pgn += ' ';
        }
        pgn += result;
        
        const blob = new Blob([pgn], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'premium-chess-game.pgn';
        a.click();
        URL.revokeObjectURL(url);
    }

    copyFEN() {
        const fen = this.game.getFEN();
        navigator.clipboard.writeText(fen).then(() => {
            // Show premium notification
            const notification = document.createElement('div');
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: var(--glass-bg);
                backdrop-filter: blur(10px);
                border: 1px solid var(--glass-border);
                border-radius: var(--radius-base);
                padding: var(--space-16);
                color: var(--color-text);
                box-shadow: var(--premium-shadow-2);
                z-index: 3000;
                animation: slideInRight 0.3s ease-out;
            `;
            notification.textContent = '✅ FEN notation copied to clipboard!';
            
            document.body.appendChild(notification);
            setTimeout(() => notification.remove(), 3000);
        }).catch(() => {
            alert(`FEN: ${fen}`);
        });
    }
}

// Initialize the premium chess game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PremiumChessUI();
});