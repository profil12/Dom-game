// ---------- ОСНОВНЫЕ ПАРАМЕТРЫ ИГРЫ (МЕНЕДЖМЕНТ) ----------
let food = 100;
let water = 100;
let money = 50;

let gameActive = true;
let intervalId = null;

const foodSpan = document.getElementById('foodValue');
const waterSpan = document.getElementById('waterValue');
const moneySpan = document.getElementById('moneyValue');
const foodBoxDiv = document.getElementById('foodBox');
const waterBoxDiv = document.getElementById('waterBox');

const arcadeBtn = document.getElementById('arcadeBtn');
const buyFood = document.getElementById('buyFoodBtn');
const buyWater = document.getElementById('buyWaterBtn');

// ---------- СОХРАНЕНИЕ В localStorage ----------
function saveGame() {
    const saveData = {
        food: food,
        water: water,
        money: money,
        gameActive: gameActive
    };
    localStorage.setItem('drEdgarSave', JSON.stringify(saveData));
}

function loadGame() {
    const saveData = localStorage.getItem('drEdgarSave');
    if (saveData) {
        try {
            const data = JSON.parse(saveData);
            food = data.food || 100;
            water = data.water || 100;
            money = data.money || 50;
            gameActive = data.gameActive !== undefined ? data.gameActive : true;
        } catch(e) {
            resetToDefault();
        }
    } else {
        resetToDefault();
    }
    updateResourcesUI();
    if (gameActive) checkGameOver();
}

function resetToDefault() {
    food = 100;
    water = 100;
    money = 50;
    gameActive = true;
    localStorage.removeItem('drEdgarSave');
    updateResourcesUI();
}

function clearSaveAndReset() {
    resetToDefault();
    if (intervalId) clearInterval(intervalId);
    startGameTimer();
    const statusDiv = document.getElementById('gameStatusMsg');
    if (statusDiv) statusDiv.innerText = "🔄 Игра перезапущена! Каждые 10 сек -2 еды/воды. Цель: 500💰";
}

function updateResourcesUI() {
    foodSpan.innerText = Math.floor(food);
    waterSpan.innerText = Math.floor(water);
    moneySpan.innerText = Math.floor(money);

    if (food <= 20) foodBoxDiv.classList.add('warning');
    else foodBoxDiv.classList.remove('warning');
    if (water <= 20) waterBoxDiv.classList.add('warning');
    else waterBoxDiv.classList.remove('warning');
    
    if (gameActive) saveGame();
}

function checkGameOver() {
    if (!gameActive) return true;
    if (food <= 0) {
        gameActive = false;
        showEndGameMessage("💀 Ты умер от голода. Игра окончена 💀");
        localStorage.removeItem('drEdgarSave');
        return true;
    }
    if (water <= 0) {
        gameActive = false;
        showEndGameMessage("💀 Ты умер от жажды. Игра окончена 💀");
        localStorage.removeItem('drEdgarSave');
        return true;
    }
    if (money >= 500 && gameActive === true) {
        gameActive = false;
        showEndGameMessage("🏆 Ты выжил и разбогател! Победа! 🏆");
        localStorage.removeItem('drEdgarSave');
        return true;
    }
    return false;
}

function showEndGameMessage(msg) {
    const existing = document.querySelector('.game-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'game-overlay';
    overlay.innerHTML = `
        <div class="modal-card">
            <h2>${msg}</h2>
            <button id="restartGameBtn">🔄 Начать заново / Сыграть ещё</button>
        </div>
    `;
    document.body.appendChild(overlay);
    const restartBtn = document.getElementById('restartGameBtn');
    restartBtn.addEventListener('click', () => {
        clearGameInterval();
        clearSaveAndReset();
        overlay.remove();
    });
}

function gameTick() {
    if (!gameActive) return;
    food = Math.max(0, food - 2);
    water = Math.max(0, water - 2);
    updateResourcesUI();
    const ended = checkGameOver();
    if (ended && intervalId) {
        clearInterval(intervalId);
        intervalId = null;
    }
}

function startGameTimer() {
    if (intervalId) clearInterval(intervalId);
    intervalId = setInterval(() => gameTick(), 10000);
}

function clearGameInterval() {
    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
    }
}

function resetFullGame() {
    clearSaveAndReset();
    const overlayRem = document.querySelector('.game-overlay');
    if (overlayRem) overlayRem.remove();
}

function buyFoodAction() {
    if (!gameActive) return;
    if (money >= 10) {
        money -= 10;
        food += 20;
        updateResourcesUI();
        checkGameOver();
    } else {
        showTemporaryMsg("❌ Не хватает денег! Иди в аркаду.", 1500);
    }
}

function buyWaterAction() {
    if (!gameActive) return;
    if (money >= 10) {
        money -= 10;
        water += 20;
        updateResourcesUI();
        checkGameOver();
    } else {
        showTemporaryMsg("❌ Не хватает денег! Иди в аркаду.", 1500);
    }
}

let tempMsgTimeout = null;
function showTemporaryMsg(msg, duration) {
    const statusDiv = document.getElementById('gameStatusMsg');
    const original = statusDiv.innerText;
    statusDiv.innerText = msg;
    if (tempMsgTimeout) clearTimeout(tempMsgTimeout);
    tempMsgTimeout = setTimeout(() => {
        if (gameActive) statusDiv.innerText = original;
        else statusDiv.innerText = "Игра завершена, нажмите перезапуск";
    }, duration);
}

// ---------- МИНИ-ИГРА АРКАДА (С ТАЧ-КНОПКАМИ) ----------
let arcadeActive = false;
let arcadeModal = null;

const GRID_SIZE = 5;
let playerRow = 2;
let playerCol = 2;
let items = [];
let timerRemaining = 15;
let arcadeInterval = null;
let collectedFoodArc = 0;
let collectedWaterArc = 0;
let canvas, ctx;
let isMoving = false;

function spawnRandomItem() {
    if (!arcadeActive) return;
    if (items.length >= 6) return;
    
    let freeCells = [];
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const isPlayer = (playerRow === r && playerCol === c);
            const hasItem = items.some(it => it.row === r && it.col === c);
            if (!isPlayer && !hasItem) {
                freeCells.push({ row: r, col: c });
            }
        }
    }
    if (freeCells.length === 0) return;
    
    const rand = freeCells[Math.floor(Math.random() * freeCells.length)];
    const type = Math.random() < 0.5 ? 'food' : 'water';
    items.push({ row: rand.row, col: rand.col, type });
}

function drawArcade() {
    if (!canvas || !ctx) return;
    
    const containerWidth = canvas.parentElement.clientWidth - 40;
    const cellSize = Math.min(70, Math.floor(containerWidth / GRID_SIZE));
    canvas.width = GRID_SIZE * cellSize;
    canvas.height = GRID_SIZE * cellSize;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            ctx.fillStyle = '#102b30';
            ctx.fillRect(c * cellSize, r * cellSize, cellSize - 1, cellSize - 1);
            ctx.strokeStyle = '#0cf3';
            ctx.strokeRect(c * cellSize, r * cellSize, cellSize - 1, cellSize - 1);
        }
    }
    
    items.forEach(it => {
        const x = it.col * cellSize;
        const y = it.row * cellSize;
        ctx.font = `${cellSize * 0.6}px monospace`;
        if (it.type === 'food') {
            ctx.fillStyle = '#f9d56e';
            ctx.fillText('🍎', x + cellSize * 0.2, y + cellSize * 0.75);
        } else {
            ctx.fillStyle = '#6ac4ff';
            ctx.fillText('💧', x + cellSize * 0.2, y + cellSize * 0.75);
        }
    });
    
    const px = playerCol * cellSize;
    const py = playerRow * cellSize;
    ctx.fillStyle = '#fe4eff';
    ctx.shadowBlur = 8;
    ctx.fillRect(px + 5, py + 5, cellSize - 10, cellSize - 10);
    ctx.fillStyle = 'white';
    ctx.font = `${cellSize * 0.5}px monospace`;
    ctx.fillText('😺', px + cellSize * 0.25, py + cellSize * 0.7);
    ctx.shadowBlur = 0;
}

function movePlayer(drow, dcol) {
    if (!arcadeActive) return;
    if (isMoving) return;
    
    isMoving = true;
    
    const newRow = playerRow + drow;
    const newCol = playerCol + dcol;
    
    if (newRow >= 0 && newRow < GRID_SIZE && newCol >= 0 && newCol < GRID_SIZE) {
        playerRow = newRow;
        playerCol = newCol;
        
        const itemIndex = items.findIndex(it => it.row === playerRow && it.col === playerCol);
        if (itemIndex !== -1) {
            const item = items[itemIndex];
            if (item.type === 'food') {
                collectedFoodArc++;
            } else {
                collectedWaterArc++;
            }
            items.splice(itemIndex, 1);
            showArcadeMsg(`+5 ресурса!`, 400);
            updateArcadeTimerDisplay();
        }
        drawArcade();
    }
    
    setTimeout(() => {
        isMoving = false;
    }, 150);
}

let arcadeMsgTimeout = null;
function showArcadeMsg(msg, dur) {
    const msgDiv = document.getElementById('arcadeStatusMsg');
    if (!msgDiv) return;
    msgDiv.innerText = msg;
    if (arcadeMsgTimeout) clearTimeout(arcadeMsgTimeout);
    arcadeMsgTimeout = setTimeout(() => {
        if (msgDiv) msgDiv.innerText = '';
    }, dur);
}

function updateArcadeTimerDisplay() {
    const timerDiv = document.getElementById('arcadeTimer');
    if (timerDiv) timerDiv.innerText = `⏱️ ${timerRemaining} сек`;
    const scoreDiv = document.getElementById('arcadeScore');
    if (scoreDiv) scoreDiv.innerText = `🍎 x${collectedFoodArc}  💧 x${collectedWaterArc}`;
}

function arcadeTick() {
    if (!arcadeActive) return;
    if (timerRemaining <= 0) {
        finishArcadeAndReward();
        return;
    }
    timerRemaining--;
    updateArcadeTimerDisplay();
    if (Math.random() < 0.4) spawnRandomItem();
    drawArcade();
}

function finishArcadeAndReward() {
    if (!arcadeActive) return;
    arcadeActive = false;
    if (arcadeInterval) clearInterval(arcadeInterval);
    arcadeInterval = null;
    
    if (gameActive) {
        const foodGain = collectedFoodArc * 5;
        const waterGain = collectedWaterArc * 5;
        food += foodGain;
        water += waterGain;
        money += Math.floor((collectedFoodArc + collectedWaterArc) * 1.5);
        updateResourcesUI();
        checkGameOver();
        showTemporaryMsg(`✅ Аркада: +${foodGain} еды, +${waterGain} воды, +${Math.floor((collectedFoodArc+collectedWaterArc)*1.5)}💰`, 3000);
    }
    closeArcadeModal(false);
}

function closeArcadeModal(withoutReward = false) {
    if (arcadeModal && arcadeModal.parentNode) arcadeModal.remove();
    if (arcadeInterval) clearInterval(arcadeInterval);
    arcadeInterval = null;
    arcadeActive = false;
    if (withoutReward && gameActive) {
        showTemporaryMsg("🔁 Вы вышли из аркады без награды.", 1500);
    }
}

// Функция для тач-кнопок
function addTouchControls(modal) {
    const controlPanel = document.createElement('div');
    controlPanel.style.cssText = `
        display: flex;
        justify-content: center;
        gap: 15px;
        margin-top: 15px;
        flex-wrap: wrap;
    `;
    
    const arrows = [
        { row: -1, col: 0, symbol: '⬆️', label: 'Вверх' },
        { row: 1, col: 0, symbol: '⬇️', label: 'Вниз' },
        { row: 0, col: -1, symbol: '⬅️', label: 'Влево' },
        { row: 0, col: 1, symbol: '➡️', label: 'Вправо' }
    ];
    
    arrows.forEach(arrow => {
        const btn = document.createElement('button');
        btn.textContent = arrow.symbol;
        btn.style.cssText = `
            font-size: 2.5rem;
            padding: 15px 25px;
            background: #1a2a33;
            border: 2px solid #0cf;
            border-radius: 20px;
            color: #0cf;
            cursor: pointer;
            touch-action: manipulation;
            box-shadow: 0 0 10px cyan;
            transition: 0.05s linear;
        `;
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            movePlayer(arrow.row, arrow.col);
            btn.style.transform = 'scale(0.95)';
        });
        btn.addEventListener('touchend', () => {
            btn.style.transform = 'scale(1)';
        });
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            movePlayer(arrow.row, arrow.col);
            btn.style.transform = 'scale(0.95)';
        });
        btn.addEventListener('mouseup', () => {
            btn.style.transform = 'scale(1)';
        });
        controlPanel.appendChild(btn);
    });
    
    const arcadePanel = modal.querySelector('.arcade-panel');
    arcadePanel.appendChild(controlPanel);
    
    // Добавляем подсказку для ПК
    const pcHint = document.createElement('div');
    pcHint.style.cssText = `
        font-size: 11px;
        color: #6f9fbf;
        margin-top: 8px;
        text-align: center;
    `;
    pcHint.innerText = '🖱️ На ПК: стрелки / WASD | 📱 На телефоне: кнопки выше';
    arcadePanel.appendChild(pcHint);
}

function startArcadeGame() {
    if (!gameActive) {
        showTemporaryMsg("Игра окончена, перезапустите сессию", 1300);
        return;
    }
    if (arcadeActive) return;
    if (arcadeModal) arcadeModal.remove();
    
    arcadeActive = true;
    collectedFoodArc = 0;
    collectedWaterArc = 0;
    playerRow = 2;
    playerCol = 2;
    items = [];
    timerRemaining = 15;
    isMoving = false;
    
    for (let i = 0; i < 3; i++) spawnRandomItem();

    const modal = document.createElement('div');
    modal.className = 'arcade-modal';
    modal.innerHTML = `
        <div class="arcade-panel">
            <div class="arcade-header">
                <span id="arcadeTimer">⏱️ 15 сек</span>
                <span id="arcadeScore">🍎 x0  💧 x0</span>
            </div>
            <canvas id="arcadeCanvas" width="350" height="350"></canvas>
            <div id="arcadeStatusMsg" style="margin:6px; font-size:0.9rem; color:#ffd966"></div>
            <button class="close-arcade" id="forceExitArcade">🚪 Выйти без сохранения</button>
        </div>
    `;
    document.body.appendChild(modal);
    arcadeModal = modal;
    canvas = document.getElementById('arcadeCanvas');
    ctx = canvas.getContext('2d');
    drawArcade();
    
    // ДОБАВЛЯЕМ ТАЧ-КНОПКИ
    addTouchControls(modal);

    // Клавиатура для ПК (оставляем)
    const keyHandler = (e) => {
        if (!arcadeActive) return;
        
        let drow = 0, dcol = 0;
        const key = e.key;
        
        if (key === 'ArrowUp' || key === 'w') { drow = -1; dcol = 0; }
        else if (key === 'ArrowDown' || key === 's') { drow = 1; dcol = 0; }
        else if (key === 'ArrowLeft' || key === 'a') { drow = 0; dcol = -1; }
        else if (key === 'ArrowRight' || key === 'd') { drow = 0; dcol = 1; }
        else return;
        
        e.preventDefault();
        movePlayer(drow, dcol);
    };
    
    window.addEventListener('keydown', keyHandler);
    
    arcadeInterval = setInterval(() => arcadeTick(), 1000);
    
    const spawnInt = setInterval(() => {
        if (arcadeActive) spawnRandomItem();
    }, 900);
    
    const exitBtn = document.getElementById('forceExitArcade');
    const cleanup = () => {
        window.removeEventListener('keydown', keyHandler);
        clearInterval(spawnInt);
    };
    
    exitBtn.addEventListener('click', () => {
        cleanup();
        closeArcadeModal(true);
    });
    
    modal.addEventListener('remove', cleanup);
}

// ----- ПОДКЛЮЧАЕМ СОБЫТИЯ КНОПОК -----
arcadeBtn.addEventListener('click', () => {
    if (!gameActive) {
        showTemporaryMsg("❌ Игра завершена, перезапустите сессию", 1500);
        return;
    }
    startArcadeGame();
});
buyFood.addEventListener('click', buyFoodAction);
buyWater.addEventListener('click', buyWaterAction);

// ---------- ЗАГРУЗКА ПРИ СТАРТЕ ----------
loadGame();
startGameTimer();