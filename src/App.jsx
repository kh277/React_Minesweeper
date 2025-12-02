import './App.css';
import { useState } from 'react';


// 보드판 초기화 : 구간 [l, r]에서 무작위로 숫자 count개 추출
function getRandomNumber(l, r, count) {
  const num = [];
  for (let i=l; i<=r; i++)
    num.push(i);

  for (let i=num.length-1; i>0; i--) {
    const j = Math.floor(Math.random() * (i+1));
    [num[i], num[j]] = [num[j], num[i]];
  }

  return num.slice(0, count);
}


// 보드판 초기화 : 지뢰 주변 숫자 작성
function setNumber(N, board) {
  const dx = [-1, 1, 0, 0, -1, -1, 1, 1];
  const dy = [0, 0, -1, 1, -1, 1, -1, 1];
  for (let y=0; y<N; y++) {
    for (let x=0; x<N; x++) {
      if (board[y][x] === 9)
      {
        for (let i=0; i<8; i++) {
          const ny = y + dy[i];
          const nx = x + dx[i];
          if (ny >= 0 && ny < N && nx >= 0 && nx < N && board[ny][nx] !== 9)
            board[ny][nx] += 1
        }
      }
    }
  }
}


// 보드판 초기화 함수
function initBoard(N, mineCount) {
  // 랜덤하게 mineCount개의 숫자 추출
  const mineIndex = getRandomNumber(0, N*N-1, mineCount);
  console.log("mineIndex :", mineIndex);

  // 보드판 초기화 및 지뢰 배치
  let board = Array.from({ length: N }, () => Array(N).fill(0));
  for (let i=0; i<mineCount; i++) {
    const y = Math.floor(mineIndex[i]/N);
    const x = mineIndex[i]%N;
    board[y][x] = 9;
  }

  // 지뢰 주변 숫자 작성
  setNumber(N, board)

  return board;
}


// 격자 컴포넌트
function Cell(props) {
  let text = "";
  let cssName = 'opencell';

  // 열린 칸
  if (props.cover === 0) {
    // 폭탄 칸
    if (props.value === 9) {
      text = "💣";
      cssName = 'bombcell';
    }
    // 숫자가 0인 칸
    else if (props.value === 0)
      text = "";
    // 숫자가 1 이상 적힌 칸
    else
      text = props.value;
  }

  // 아직 열리지 않은 칸
  else if (props.cover === 1) {
    text = '';
    cssName = 'covercell';
  }

  // 지뢰 체크 칸
  else if (props.cover === 2) {
    text = '🚩';
    cssName = 'checkcell';
  }

  // ? 체크 칸
  else if (props.cover === 3) {
    text = '❔';
    cssName = 'checkcell';
  }


  return (
    <div
      className={cssName}
      id={props.id}
      value={props.value}
      cover={props.cover}
      onClick={props.onClick}
      onContextMenu={props.onRightClick}
    >{text}</div>
  )
}


function Game() {
  const N = 12;
  const mineCount = 20;
  const dx = [-1, 1, 0, 0, -1, -1, 1, 1];
  const dy = [0, 0, -1, 1, -1, 1, -1, 1];

  /*
  board의 1~9 : 주변 8칸에 존재하는 지뢰의 개수
  cover의 0~3 : 열린 칸(0), 가려진 칸(1), 지뢰 표시(2), ? 표시(3)
  */
  const [board, setBoard] = useState(() => initBoard(N, mineCount));
  const [cover, setCover] = useState(() => Array.from({length: N}, () => Array(N).fill(1)));
  const [isGameOver, setIsGameOver] = useState(false);

  // 칸이 클릭되었을 경우 처리
  const handleCellClick = (index) => {
    if (isGameOver === true)
      return;

    const x = index%N;
    const y = Math.floor(index/N);

    // 이미 열린 칸이거나 체크된 칸인 경우
    if (cover[y][x] === 0 || cover[y][x] === 2)
      return;
    
    // 지뢰가 있는 칸일 경우 -> 게임 오버 처리
    if (board[y][x] === 9) {
      const newCover = cover.map(row => [...row]);
      for (let ty=0; ty<N; ty++) {
        for (let tx=0; tx<N; tx++) {
          if (board[ty][tx] === 9)
            newCover[ty][tx] = 0;
        }
      }
      setCover(newCover);
      setIsGameOver(true);
      return;
    }

    // 0이 적힌 칸일 경우 -> BFS로 연결된 칸 전부 오픈
    else if (board[y][x] === 0) {
      const visited = Array.from({ length: N }, () => Array(N).fill(false));
      const layers = [];

      let q = [];
      let head = 0;
      q.push([y, x, 0]);
      visited[y][x] = true;

      while (head < q.length) {
        const [curY, curX, curDepth] = q[head++];

        if (!layers[curDepth])
          layers[curDepth] = [];
        layers[curDepth].push([curY, curX]);

        for (let dir=0; dir<8; dir++) {
          const nextX = curX + dx[dir];
          const nextY = curY + dy[dir];

          if (0 <= nextX && nextX < N && 0 <= nextY && nextY < N && !visited[nextY][nextX]) {
            visited[nextY][nextX] = true;
            if (board[nextY][nextX] === 0)
              q.push([nextY, nextX, curDepth+1]);
            else {
              if (!layers[curDepth+1])
                layers[curDepth+1] = [];
              layers[curDepth+1].push([nextY, nextX]);
            }
          }
        }
      }

      const delay = 35;
      layers.forEach((cells, depth) => {
        setTimeout(() => {
          setCover(prev => {
            const newCover = prev.map(row => [...row]);
            cells.forEach(([cy, cx]) => {
              newCover[cy][cx] = 0;
            });
            return newCover;
          });
        }, depth*delay);
      });
      return;
    }

    // 일반 칸일 경우
    const newCover = cover.map(row => [...row]);
    newCover[y][x] = 0;
    setCover(newCover);
    return;
  }

  // 칸이 우클릭되었을 경우 처리
  const handleCellRightClick = (event, index) => {
    event.preventDefault();

    if (isGameOver === true)
      return;

    const x = index%N;
    const y = Math.floor(index/N);

    // 이미 열린 칸인 경우
    if (cover[y][x] === 0)
      return;
    // 아직 열리지 않은 칸인 경우
    else {
      const newCover = cover.map(row => [...row]);
      newCover[y][x] = (newCover[y][x]) % 3 + 1;
      setCover(newCover);
    }
  }

  // 초기 격자 배치
  const cells = [];
  for (let i = 0; i < N * N; i++) {
    const y = Math.floor(i/N);
    const x = i%N;

    cells.push(
      <Cell
        key={i}
        id={i}
        value={board[y][x]}
        cover={cover[y][x]}
        className="covercell"
        onClick={() => handleCellClick(i)}
        onRightClick={(event) => handleCellRightClick(event, i)}
      />
    );
  }

  return (
    <div className='board'>
      {cells}
    </div>
  )
}

function App() {
  let curTime = 0;
  let leftMine = 0;
  const startTime = Date.now();

  return (
    <div className="App">
      <header className='header'>
        <h3>현재 시간 : {curTime} 찾은 지뢰 개수 : {leftMine}</h3>
      </header>

      <main>
        <Game />
      </main>
      <footer className="footer">
        kh277 제작
      </footer>
    </div>
  );
}

export default App;
