// 游戏配置
const gameConfig = {
    difficulties: {
        easy: {
            gridSize: 4,
            totalCards: 16,
            totalPairs: 8,
            repeatCount: 2, // 每种水果出现2次
            initialDisplayTime: 3000, // 3秒
            flipBackTime: 1000
        },
        medium: {
            gridSize: 9,
            totalCards: 81,
            totalPairs: 40,
            repeatCount: 4, // 每种水果出现4次
            initialDisplayTime: 3000,
            flipBackTime: 1000
        },
        hard: {
            gridSize: 12,
            totalCards: 144,
            totalPairs: 72,
            repeatCount: 8, // 每种水果出现8次
            initialDisplayTime: 3000,
            flipBackTime: 1000
        }
    },
    fruits: ['🍎', '🍌', '🍇', '🍉', '🍒', '🍓', '🍍', '🥭', '🍑', '🍋', '🍊', '🍐', '🍏', '🥝', '🍈', '🍅']
};

// 游戏状态
let gameState = {
    currentDifficulty: null,
    cards: [],
    flippedCards: [],
    matchedPairs: 0,
    totalPairs: 0,
    isProcessing: false,
    gameStarted: false,
    timerInterval: null,
    elapsedTime: 0,
    clickCount: 0,
    audioEnabled: true
};

// DOM元素
const elements = {
    difficultySelection: document.getElementById('difficulty-selection'),
    gameContainer: document.getElementById('game-container'),
    gameBoard: document.getElementById('game-board'),
    difficultyBtns: document.querySelectorAll('.difficulty-btn'),
    restartBtn: document.getElementById('restart-btn'),
    backBtn: document.getElementById('back-btn'),
    playAgainBtn: document.getElementById('play-again'),
    changeDifficultyBtn: document.getElementById('change-difficulty'),
    winMessage: document.getElementById('win-message'),
    matchedDisplay: document.getElementById('matched'),
    totalPairsDisplay: document.getElementById('total-pairs'),
    timerDisplay: document.getElementById('timer'),
    clicksDisplay: document.getElementById('clicks'),
    finalTimeDisplay: document.getElementById('final-time'),
    finalClicksDisplay: document.getElementById('final-clicks'),
    successSound: document.getElementById('success-sound'),
    errorSound: document.getElementById('error-sound'),
    bgMusic: document.getElementById('bg-music')
};

// 音效系统
const audioSystem = {
    playSuccess: function() {
        if (gameState.audioEnabled) {
            // 成功音效：欢快的双音
            this.playTone(880, 0.15); // A5
            setTimeout(() => this.playTone(1318.51, 0.2), 150); // E6
        }
    },
    
    playError: function() {
        if (gameState.audioEnabled) {
            // 失败音效：低沉的单音
            this.playTone(220, 0.3); // A3
        }
    },
    
    playTone: function(frequency, duration, volume = 0.3) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration);
        } catch (e) {
            console.log('Audio not supported');
        }
    },
    
    playBackgroundMusic: function() {
        // 卡农钢琴曲
        if (gameState.audioEnabled && !this.bgPlaying) {
            this.bgPlaying = true;
            this.playCanonMelody();
        }
    },
    
    stopBackgroundMusic: function() {
        this.bgPlaying = false;
        if (this.melodyTimeout) {
            clearTimeout(this.melodyTimeout);
        }
    },
    
    playCanonMelody: function() {
        if (!this.bgPlaying) return;
        
        // 卡农主题旋律（C大调）
        const canonMelody = [
            262, 294, 330, 349, 392, 349, 330, 294, 262, 294, 330, 349, 392, 349, 330, 294,
            262, 294, 330, 262, 262, 294, 330, 349, 392, 349, 330, 294, 330, 349, 392, 349,
            330, 294, 262, 294, 330, 262, 262, 294, 330, 349, 392, 349, 330, 294, 330, 349,
            392, 349, 330, 294, 262, 294, 330, 262, 262
        ];
        
        let noteIndex = 0;
        
        const playNextNote = () => {
            if (!this.bgPlaying) return;
            
            this.playTone(canonMelody[noteIndex], 0.5, 0.1); // 音量较低
            noteIndex = (noteIndex + 1) % canonMelody.length;
            this.melodyTimeout = setTimeout(playNextNote, 600);
        };
        
        playNextNote();
    },
    
    bgPlaying: false,
    melodyTimeout: null
};



// 选择难度
function selectDifficulty(difficulty) {
    gameState.currentDifficulty = difficulty;
    const config = gameConfig.difficulties[difficulty];
    
    // 隐藏难度选择界面，显示游戏界面
    elements.difficultySelection.style.display = 'none';
    elements.gameContainer.style.display = 'block';
    
    // 设置游戏板类名
    elements.gameBoard.className = `game-board ${difficulty}`;
    
    // 初始化游戏
    initGame();
}

// 初始化游戏
function initGame() {
    const config = gameConfig.difficulties[gameState.currentDifficulty];
    
    // 重置游戏状态
    gameState = {
        ...gameState,
        cards: [],
        flippedCards: [],
        matchedPairs: 0,
        totalPairs: config.totalPairs,
        isProcessing: false,
        gameStarted: false,
        elapsedTime: 0,
        clickCount: 0
    };
    
    // 停止计时器
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
    }
    
    // 重置UI
    elements.matchedDisplay.textContent = '0';
    elements.totalPairsDisplay.textContent = config.totalPairs;
    elements.timerDisplay.textContent = '00:00';
    elements.clicksDisplay.textContent = '0';
    elements.winMessage.classList.remove('show');
    
    // 清空游戏板
    elements.gameBoard.innerHTML = '';
    
    // 生成卡片
    generateCards();
    
    // 显示所有卡片
    showAllCards();
    
    // 延迟后隐藏卡片
    setTimeout(hideAllCards, config.initialDisplayTime);
    
    // 播放背景音乐
    audioSystem.playBackgroundMusic();
}

// 生成卡片
function generateCards() {
    const config = gameConfig.difficulties[gameState.currentDifficulty];
    const repeatCount = config.repeatCount;
    
    // 计算需要的水果种类数量
    const fruitTypesNeeded = Math.ceil(config.totalCards / repeatCount);
    
    // 创建水果数组（考虑重复次数）
    let fruitArray = [];
    for (let i = 0; i < fruitTypesNeeded; i++) {
        const fruit = gameConfig.fruits[i % gameConfig.fruits.length];
        for (let j = 0; j < repeatCount; j++) {
            fruitArray.push(fruit);
        }
    }
    
    // 如果卡片数量不足，补充
    while (fruitArray.length < config.totalCards) {
        const fruit = gameConfig.fruits[fruitArray.length % gameConfig.fruits.length];
        fruitArray.push(fruit);
    }
    
    // 截取所需数量
    fruitArray = fruitArray.slice(0, config.totalCards);
    
    // 打乱顺序
    fruitArray = shuffleArray(fruitArray);
    
    // 创建卡片元素
    fruitArray.forEach((fruit, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.setAttribute('data-index', index);
        card.setAttribute('data-fruit', fruit);
        card.style.setProperty('--fruit', `'${fruit}'`);
        elements.gameBoard.appendChild(card);
    });
    
    // 更新卡片引用
    gameState.cards = Array.from(elements.gameBoard.children);
}

// 显示所有卡片
function showAllCards() {
    gameState.cards.forEach(card => {
        card.classList.add('flipped');
    });
}

// 隐藏所有卡片
function hideAllCards() {
    gameState.cards.forEach(card => {
        card.classList.remove('flipped');
    });
    gameState.gameStarted = true;
}

// 洗牌函数
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// 开始计时
function startTimer() {
    if (gameState.timerInterval) return;
    
    gameState.timerInterval = setInterval(() => {
        gameState.elapsedTime++;
        updateTimerDisplay();
    }, 1000);
}

// 停止计时
function stopTimer() {
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
        gameState.timerInterval = null;
    }
}

// 更新计时器显示
function updateTimerDisplay() {
    const minutes = Math.floor(gameState.elapsedTime / 60);
    const seconds = gameState.elapsedTime % 60;
    elements.timerDisplay.textContent = 
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// 处理卡片点击
function handleCardClick(e) {
    const card = e.target;
    
    // 检查是否可以点击
    if (!gameState.gameStarted || 
        gameState.isProcessing || 
        card.classList.contains('flipped') || 
        card.classList.contains('matched')) {
        return;
    }
    
    // 第一次点击开始计时
    if (gameState.clickCount === 0) {
        startTimer();
    }
    
    // 增加点击次数
    gameState.clickCount++;
    elements.clicksDisplay.textContent = gameState.clickCount;
    
    // 翻转卡片
    card.classList.add('flipped');
    gameState.flippedCards.push(card);
    
    // 检查是否翻转了两张卡片
    if (gameState.flippedCards.length === 2) {
        checkMatch();
    }
}

// 检查匹配
function checkMatch() {
    gameState.isProcessing = true;
    
    const [card1, card2] = gameState.flippedCards;
    const fruit1 = card1.getAttribute('data-fruit');
    const fruit2 = card2.getAttribute('data-fruit');
    
    if (fruit1 === fruit2) {
        // 匹配成功
        setTimeout(() => {
            card1.classList.add('matched');
            card2.classList.add('matched');
            gameState.matchedPairs++;
            elements.matchedDisplay.textContent = gameState.matchedPairs;
            gameState.flippedCards = [];
            gameState.isProcessing = false;
            
            // 播放成功音效
            audioSystem.playSuccess();
            
            // 检查是否胜利
            checkWin();
        }, 500);
    } else {
        // 匹配失败
        const config = gameConfig.difficulties[gameState.currentDifficulty];
        setTimeout(() => {
            card1.classList.remove('flipped');
            card2.classList.remove('flipped');
            gameState.flippedCards = [];
            gameState.isProcessing = false;
            
            // 播放错误音效
            audioSystem.playError();
        }, config.flipBackTime);
    }
}

// 检查胜利
function checkWin() {
    if (gameState.matchedPairs === gameState.totalPairs) {
        stopTimer();
        audioSystem.stopBackgroundMusic();
        
        // 显示胜利信息
        elements.finalTimeDisplay.textContent = elements.timerDisplay.textContent;
        elements.finalClicksDisplay.textContent = gameState.clickCount;
        elements.winMessage.classList.add('show');
    }
}

// 重新开始游戏
function restartGame() {
    stopTimer();
    audioSystem.stopBackgroundMusic();
    initGame();
}

// 返回难度选择
function backToDifficulty() {
    stopTimer();
    audioSystem.stopBackgroundMusic();
    
    elements.gameContainer.style.display = 'none';
    elements.difficultySelection.style.display = 'block';
    elements.winMessage.classList.remove('show');
}

// 事件监听
function setupEventListeners() {
    // 难度选择按钮
    elements.difficultyBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const difficulty = btn.getAttribute('data-difficulty');
            selectDifficulty(difficulty);
        });
    });
    
    // 游戏板点击事件（事件委托）
    elements.gameBoard.addEventListener('click', (e) => {
        if (e.target.classList.contains('card')) {
            handleCardClick(e);
        }
    });
    
    // 重新开始按钮
    elements.restartBtn.addEventListener('click', restartGame);
    
    // 返回难度按钮
    elements.backBtn.addEventListener('click', backToDifficulty);
    
    // 再玩一次按钮
    elements.playAgainBtn.addEventListener('click', restartGame);
    
    // 更换难度按钮
    elements.changeDifficultyBtn.addEventListener('click', backToDifficulty);
}

// 初始化
function init() {
    // 设置CSS变量，用于卡片正面显示水果
    const style = document.createElement('style');
    style.textContent = `
        .card::after {
            content: var(--fruit);
        }
    `;
    document.head.appendChild(style);
    
    // 设置事件监听
    setupEventListeners();
}

// 启动游戏
init();