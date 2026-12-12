import { useMemo, useState } from 'react'
import { Chess, type Square } from 'chess.js'
import { RotateCcw, Undo2, Crown } from 'lucide-react'

const pieces: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟︎',
}

export default function ChessGame() {
  const [fenHistory, setFenHistory] = useState<string[]>([new Chess().fen()])
  const [selected, setSelected] = useState<Square | null>(null)
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null)
  const [error, setError] = useState('')
  const game = useMemo(() => new Chess(fenHistory[fenHistory.length - 1]), [fenHistory])
  const legalMoves = selected ? game.moves({ square: selected, verbose: true }) : []
  const destinations = new Set(legalMoves.map(move => move.to))
  const board = game.board()
  const history = game.history()
  const finished = game.isGameOver()
  const status = game.isCheckmate()
    ? `Мат! Победили ${game.turn() === 'w' ? 'чёрные' : 'белые'}.`
    : game.isStalemate() ? 'Пат. Ничья.'
    : game.isThreefoldRepetition() ? 'Ничья: троекратное повторение.'
    : game.isInsufficientMaterial() ? 'Ничья: недостаточно материала.'
    : game.isDraw() ? 'Ничья.'
    : `${game.turn() === 'w' ? 'Белые' : 'Чёрные'} ходят${game.isCheck() ? ' · Шах!' : ''}`

  const makeMove = (from: Square, to: Square, promotionPiece?: 'q' | 'r' | 'b' | 'n') => {
    const next = new Chess(game.fen())
    try {
      next.move({ from, to, ...(promotionPiece ? { promotion: promotionPiece } : {}) })
      setFenHistory(current => [...current, next.fen()])
      setSelected(null)
      setPromotion(null)
      setError('')
    } catch {
      setError('Такой ход невозможен.')
    }
  }

  const chooseSquare = (square: Square) => {
    if (finished || promotion) return
    if (selected) {
      const candidate = legalMoves.find(move => move.to === square)
      if (candidate) {
        if (candidate.promotion) setPromotion({ from: selected, to: square })
        else makeMove(selected, square)
        return
      }
    }
    const piece = game.get(square)
    if (piece && piece.color === game.turn()) {
      setSelected(square)
      setError('')
    } else {
      setSelected(null)
    }
  }

  const undo = () => {
    if (fenHistory.length < 2) return
    setFenHistory(current => current.slice(0, -1))
    setSelected(null)
    setPromotion(null)
    setError('')
  }
  const restart = () => {
    setFenHistory([new Chess().fen()])
    setSelected(null)
    setPromotion(null)
    setError('')
  }

  return <div className="chess-game">
    <div className="game-card-head"><Crown/><div><h3>Шахматы</h3><p>Полноценные правила · два игрока на одном устройстве</p></div></div>
    <div className="chess-status"><strong>{status}</strong><span>{history.length} ходов</span></div>
    <div className="chess-board" role="grid" aria-label="Шахматная доска">
      {board.flatMap((row, rank) => row.map((piece, file) => {
        const square = `${'abcdefgh'[file]}${8-rank}` as Square
        const isLight = (rank + file) % 2 === 0
        const isSelected = selected === square
        const isLast = history.length > 0 && (game.history({ verbose: true }).slice(-1)[0]?.to === square || game.history({ verbose: true }).slice(-1)[0]?.from === square)
        return <button type="button" role="gridcell" key={square} aria-label={square} className={`chess-square ${isLight ? 'light' : 'dark'} ${isSelected ? 'selected' : ''} ${isLast ? 'last-move' : ''} ${destinations.has(square) ? 'legal-target' : ''}`} onClick={() => chooseSquare(square)}>
          {piece && <span className={piece.color === 'w' ? 'white-piece' : 'black-piece'}>{pieces[piece.color + piece.type]}</span>}
          {file === 0 && <small className="chess-rank">{8-rank}</small>}
          {rank === 7 && <small className="chess-file">{'abcdefgh'[file]}</small>}
        </button>
      }))}
    </div>
    {promotion && <div className="chess-promotion"><strong>Выбери фигуру для превращения:</strong>{(['q','r','b','n'] as const).map(piece => <button key={piece} onClick={() => makeMove(promotion.from, promotion.to, piece)}>{pieces['w'+piece]}</button>)}</div>}
    <div className="chess-controls"><button className="outline-button" onClick={undo} disabled={fenHistory.length < 2}><Undo2 size={15}/> Отменить ход</button><button className="outline-button" onClick={restart}><RotateCcw size={15}/> Новая партия</button></div>
    {error && <p className="chess-error">{error}</p>}
    <div className="chess-moves"><strong>История партии</strong><div>{history.length ? history.map((move, index) => index % 2 === 0 ? <span key={index}>{Math.floor(index/2)+1}. {move} </span> : <span key={index}>{move} </span>) : <small>Сделайте первый ход.</small>}</div></div>
    <p className="chess-note">Ходы проверяются по правилам шахмат: шах, мат, пат, рокировка, взятие на проходе и превращение пешки.</p>
  </div>
}
