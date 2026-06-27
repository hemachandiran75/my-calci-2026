
document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const body = document.body;
  const modeTabs = document.querySelector('.mode-tabs');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const toggleHistoryBtn = document.getElementById('toggle-history-btn');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const historySidebar = document.getElementById('history-sidebar');
  const calculatorContainer = document.querySelector('.calculator-container');
  const historyList = document.getElementById('history-list');

  // Display elements
  const expressionDisplay = document.getElementById('expression-display');
  const inputDisplay = document.getElementById('input-display');
  const memoryIndicator = document.getElementById('memory-indicator');

  // Keypad Containers
  const keypads = {
    standard: document.getElementById('keypad-standard'),
    scientific: document.getElementById('keypad-scientific'),
    converter: document.getElementById('keypad-converter'),
  };

  // Converter elements
  const converterCategory = document.getElementById('converter-category');
  const converterFromUnit = document.getElementById('converter-from-unit');
  const converterToUnit = document.getElementById('converter-to-unit');
  const converterFromValue = document.getElementById('converter-from-value');
  const converterToValue = document.getElementById('converter-to-value');
  const convSwapBtn = document.getElementById('conv-swap');

  // Initialize Core Logic
  const calcInstance = new Calculator();
  let currentMode = 'standard'; // standard, scientific, converter
  let soundEnabled = false;
  let historyData = [];

  // Initialize UI & Settings
  initSettings();
  initHistory();
  initConverterOptions();
  refreshDisplay();

  // Initialize icons
  if (window.lucide) {
    window.lucide.createIcons();
  }

  function playClickSound() {
    // sound disabled
  }

  function createRipple(e) {
    const btn = e.currentTarget;
    const ripple = document.createElement('span');
    ripple.classList.add('ripple');
    
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    
    btn.appendChild(ripple);
    
    ripple.addEventListener('animationend', () => {
      ripple.remove();
    });
  }

  // Attach ripple to all keys and header controls
  document.querySelectorAll('.key, .control-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      playClickSound();
      if (e.clientX && e.clientY) {
        createRipple(e);
      }
    });
  });

  // --- THEME ---
  function initSettings() {
    // Theme
    const savedTheme = localStorage.getItem('auracalc_theme');
    if (savedTheme === 'light') {
      body.classList.remove('dark-theme');
      body.classList.add('light-theme');
    } else {
      body.classList.remove('light-theme');
      body.classList.add('dark-theme');
    }
  }

  themeToggleBtn.addEventListener('click', () => {
    if (body.classList.contains('dark-theme')) {
      body.classList.remove('dark-theme');
      body.classList.add('light-theme');
      localStorage.setItem('auracalc_theme', 'light');
    } else {
      body.classList.remove('light-theme');
      body.classList.add('dark-theme');
      localStorage.setItem('auracalc_theme', 'dark');
    }
  });



  // --- TABS CONTROL ---
  modeTabs.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const mode = btn.getAttribute('data-mode');
      
      // Update Tabs UI
      modeTabs.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      setMode(mode);
    });
  });

  function setMode(mode) {
    if (currentMode === mode) return;

    const bodyEl = document.querySelector('.calculator-body');
    bodyEl.classList.add('switching-3d');

    // Change modes halfway through the rotation animation
    setTimeout(() => {
      currentMode = mode;
      
      // Toggle active keypads
      Object.keys(keypads).forEach(k => {
        if (k === mode) {
          keypads[k].classList.add('active');
        } else {
          keypads[k].classList.remove('active');
        }
      });

      // Custom display behavior for Converter mode
      if (mode === 'converter') {
        expressionDisplay.style.visibility = 'hidden';
        inputDisplay.textContent = 'Converter Mode';
        memoryIndicator.style.display = 'none';
        runConversion();
      } else {
        expressionDisplay.style.visibility = 'visible';
        refreshDisplay();
      }

      bodyEl.classList.remove('switching-3d');
    }, 200);
  }

  // --- HISTORY SIDEBAR ---
  function initHistory() {
    try {
      const saved = localStorage.getItem('auracalc_history');
      if (saved) {
        historyData = JSON.parse(saved);
        renderHistory();
      }
    } catch (e) {
      console.error(e);
    }
  }

  toggleHistoryBtn.addEventListener('click', () => {
    const isOpen = historySidebar.classList.contains('open');
    if (isOpen) {
      historySidebar.classList.remove('open');
      calculatorContainer.classList.remove('history-open');
    } else {
      historySidebar.classList.add('open');
      calculatorContainer.classList.add('history-open');
    }
  });

  clearHistoryBtn.addEventListener('click', () => {
    historyData = [];
    localStorage.removeItem('auracalc_history');
    renderHistory();
  });

  function saveHistoryItem(expr, res) {
    // Avoid duplicates or simple re-evaluations
    if (historyData.length > 0 && historyData[0].expr === expr) return;
    
    historyData.unshift({ expr, res });
    // Keep max 50
    if (historyData.length > 50) {
      historyData.pop();
    }
    
    localStorage.setItem('auracalc_history', JSON.stringify(historyData));
    renderHistory();
  }

  function renderHistory() {
    if (historyData.length === 0) {
      historyList.innerHTML = '<div class="empty-history-msg">No calculations yet</div>';
      return;
    }

    historyList.innerHTML = '';
    historyData.forEach((item, index) => {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.setAttribute('tabindex', '0');
      div.innerHTML = `
        <span class="history-expr">${item.expr}</span>
        <span class="history-res">${item.res}</span>
      `;
      div.addEventListener('click', () => {
        if (currentMode === 'converter') {
          const btn = modeTabs.querySelector('[data-mode="standard"]');
          modeTabs.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          setMode('standard');
        }
        
        calcInstance.expression = '';
        calcInstance.currentInput = item.res;
        calcInstance.isResultShown = true;
        refreshDisplay();
        
        // On mobile, close history after selecting
        if (window.innerWidth < 768) {
          historySidebar.classList.remove('open');
        }
      });
      historyList.appendChild(div);
    });
  }

  // --- CALCULATOR INTERFACE & ACTIONS ---
  
  function handleInput(val) {
    if (calcInstance.isResultShown) {
      if (/\d|\./.test(val)) {
        calcInstance.currentInput = val === '.' ? '0.' : val;
      } else {
        // Operator clicked, continue from previous result
        calcInstance.expression = calcInstance.currentInput;
        calcInstance.currentInput = val;
      }
      calcInstance.isResultShown = false;
    } else {
      if (calcInstance.currentInput === '0' && val !== '.') {
        calcInstance.currentInput = val;
      } else {
        // Prevent double decimals
        if (val === '.' && calcInstance.currentInput.includes('.')) return;
        calcInstance.currentInput += val;
      }
    }
    refreshDisplay();
  }

  function handleOperator(op) {
    if (calcInstance.isResultShown) {
      calcInstance.expression = calcInstance.currentInput + ' ' + op + ' ';
      calcInstance.currentInput = '0';
      calcInstance.isResultShown = false;
    } else {
      // If operator clicked when input is 0 or empty, we could replace previous operator
      if (calcInstance.currentInput === '0' || calcInstance.currentInput === '') {
        const trimmed = calcInstance.expression.trim();
        const lastChar = trimmed.charAt(trimmed.length - 1);
        if ('+-*/^'.indexOf(lastChar) !== -1) {
          calcInstance.expression = trimmed.substring(0, trimmed.length - 1) + op + ' ';
        } else {
          calcInstance.expression += ' ' + op + ' ';
        }
      } else {
        calcInstance.expression += calcInstance.currentInput + ' ' + op + ' ';
        calcInstance.currentInput = '0';
      }
    }
    refreshDisplay();
  }

  function clearAll() {
    calcInstance.expression = '';
    calcInstance.currentInput = '0';
    calcInstance.isResultShown = false;
    refreshDisplay();
  }

  function backspace() {
    if (calcInstance.isResultShown) {
      clearAll();
      return;
    }
    if (calcInstance.currentInput.length > 1) {
      calcInstance.currentInput = calcInstance.currentInput.slice(0, -1);
    } else {
      calcInstance.currentInput = '0';
    }
    refreshDisplay();
  }

  function toggleSign() {
    if (calcInstance.currentInput.startsWith('-')) {
      calcInstance.currentInput = calcInstance.currentInput.substring(1);
    } else if (calcInstance.currentInput !== '0') {
      calcInstance.currentInput = '-' + calcInstance.currentInput;
    }
    refreshDisplay();
  }

  function calculateResult() {
    if (calcInstance.expression === '' && !calcInstance.isResultShown) return;

    let fullExpr = calcInstance.expression + calcInstance.currentInput;
    
    // Balance open parenthesis automatically if needed
    const openCount = (fullExpr.match(/\(/g) || []).length;
    const closeCount = (fullExpr.match(/\)/g) || []).length;
    if (openCount > closeCount) {
      fullExpr += ')'.repeat(openCount - closeCount);
    }

    const result = calcInstance.evaluate(fullExpr);
    
    if (result !== 'Error') {
      saveHistoryItem(fullExpr, result);
    }

    calcInstance.expression = '';
    calcInstance.currentInput = result;
    calcInstance.isResultShown = true;
    refreshDisplay();
  }

  function handleScientific(action) {
    if (action === 'deg-rad') {
      calcInstance.isRadMode = !calcInstance.isRadMode;
      const degRadBtn = document.getElementById('sci-deg-rad');
      if (calcInstance.isRadMode) {
        degRadBtn.textContent = 'RAD';
        degRadBtn.classList.add('deg-active');
      } else {
        degRadBtn.textContent = 'DEG';
        degRadBtn.classList.remove('deg-active');
      }
      return;
    }

    // Memory operations
    if (['mc', 'mr', 'm+', 'm-'].includes(action)) {
      let val = parseFloat(calcInstance.currentInput);
      if (isNaN(val)) return;

      switch (action) {
        case 'mc':
          calcInstance.memoryClear();
          break;
        case 'mr':
          calcInstance.memoryRecall();
          break;
        case 'm+':
          calcInstance.memoryAdd(calcInstance.currentInput);
          calcInstance.isResultShown = true;
          break;
        case 'm-':
          calcInstance.memorySubtract(calcInstance.currentInput);
          calcInstance.isResultShown = true;
          break;
      }
      refreshDisplay();
      return;
    }

    // Functions sin(, cos(, tan(, ln(, log(, sqrt(
    if (['sin(', 'cos(', 'tan(', 'ln(', 'log(', 'sqrt('].includes(action)) {
      if (calcInstance.isResultShown || calcInstance.currentInput === '0') {
        calcInstance.currentInput = action;
        calcInstance.isResultShown = false;
      } else {
        // Append function
        calcInstance.currentInput += action;
      }
      refreshDisplay();
      return;
    }

    // Constants pi, e
    if (action === 'pi' || action === 'e') {
      const sym = action === 'pi' ? 'π' : 'e';
      if (calcInstance.isResultShown || calcInstance.currentInput === '0') {
        calcInstance.currentInput = sym;
        calcInstance.isResultShown = false;
      } else {
        calcInstance.currentInput += sym;
      }
      refreshDisplay();
      return;
    }

    // Factorial !
    if (action === '!') {
      if (calcInstance.isResultShown) {
        calcInstance.expression = calcInstance.currentInput + '!';
        calcInstance.currentInput = '0';
        calcInstance.isResultShown = false;
      } else {
        calcInstance.currentInput += '!';
      }
      refreshDisplay();
      return;
    }

    // Power ^
    if (action === '^') {
      if (calcInstance.isResultShown) {
        calcInstance.expression = calcInstance.currentInput + '^';
        calcInstance.currentInput = '0';
        calcInstance.isResultShown = false;
      } else {
        calcInstance.currentInput += '^';
      }
      refreshDisplay();
      return;
    }
  }

  function handlePercent() {
    let val = parseFloat(calcInstance.currentInput);
    if (!isNaN(val)) {
      calcInstance.currentInput = (val / 100).toString();
      refreshDisplay();
    }
  }

  function refreshDisplay() {
    expressionDisplay.textContent = calcInstance.expression;
    inputDisplay.textContent = calcInstance.currentInput;

    // Handle memory active indicator
    if (calcInstance.hasMemory()) {
      memoryIndicator.style.display = 'block';
    } else {
      memoryIndicator.style.display = 'none';
    }

    // Dynamic scale down for long inputs to fit layout
    const length = calcInstance.currentInput.length;
    if (length > 15) {
      inputDisplay.style.fontSize = '1.75rem';
    } else if (length > 10) {
      inputDisplay.style.fontSize = '2.2rem';
    } else {
      inputDisplay.style.fontSize = '2.75rem';
    }
  }

  // --- KEYPAD EVENT BINDING ---
  // Standard keypad
  keypads.standard.addEventListener('click', (e) => {
    const key = e.target.closest('.key');
    if (!key) return;

    const val = key.getAttribute('data-val');
    const op = key.getAttribute('data-operator');
    const action = key.getAttribute('data-action');

    if (val) {
      if ('+-*/'.includes(val)) {
        handleOperator(val);
      } else {
        handleInput(val);
      }
    } else if (action) {
      switch (action) {
        case 'clear':
          clearAll();
          break;
        case 'backspace':
          backspace();
          break;
        case 'percent':
          handlePercent();
          break;
        case 'calculate':
          calculateResult();
          break;
      }
    }
  });

  // Scientific keypad
  keypads.scientific.addEventListener('click', (e) => {
    const key = e.target.closest('.key');
    if (!key) return;

    const val = key.getAttribute('data-val');
    const action = key.getAttribute('data-action');

    if (val) {
      if ('+-*/'.includes(val)) {
        handleOperator(val);
      } else {
        handleInput(val);
      }
    } else if (action) {
      switch (action) {
        case 'clear':
          clearAll();
          break;
        case 'backspace':
          backspace();
          break;
        case 'calculate':
          calculateResult();
          break;
        case 'sci':
          handleScientific(key.getAttribute('data-val') || key.id.replace('sci-', ''));
          break;
      }
    }
  });

  // --- KEYBOARD ACCESSIBILITY ---
  document.addEventListener('keydown', (e) => {
    // If user is typing in the unit converter fields, don't intercept standard inputs
    if (document.activeElement.tagName === 'INPUT' && !document.activeElement.classList.contains('readonly-input')) {
      // Except for specific actions like enter/esc/arrows maybe, let it input naturally
      return;
    }

    const key = e.key;

    if (currentMode === 'converter') {
      handleConverterKeyboard(e);
      return;
    }

    // Number digits and decimal
    if (/\d/.test(key) || key === '.') {
      e.preventDefault();
      handleInput(key);
      highlightKey(key);
      return;
    }

    // Basic operators
    if (key === '+') {
      e.preventDefault();
      handleOperator('+');
      highlightKey('+');
      return;
    }
    if (key === '-') {
      e.preventDefault();
      handleOperator('-');
      highlightKey('-');
      return;
    }
    if (key === '*' || key === 'x' || key === 'X') {
      e.preventDefault();
      handleOperator('*');
      highlightKey('*');
      return;
    }
    if (key === '/') {
      e.preventDefault();
      handleOperator('/');
      highlightKey('/');
      return;
    }

    // Brackets
    if (key === '(' || key === ')') {
      e.preventDefault();
      handleInput(key);
      return;
    }

    // Evaluation
    if (key === 'Enter' || key === '=') {
      e.preventDefault();
      calculateResult();
      highlightKey('=');
      return;
    }

    // Backspace & escape
    if (key === 'Backspace') {
      e.preventDefault();
      backspace();
      highlightKey('backspace');
      return;
    }
    if (key === 'Escape') {
      e.preventDefault();
      clearAll();
      highlightKey('clear');
      return;
    }

    // Percent
    if (key === '%') {
      e.preventDefault();
      handlePercent();
      return;
    }

    // Scientific shortcuts
    if (currentMode === 'scientific') {
      if (key === '^') {
        e.preventDefault();
        handleScientific('^');
        return;
      }
      if (key === '!') {
        e.preventDefault();
        handleScientific('!');
        return;
      }
      if (key.toLowerCase() === 'p') {
        e.preventDefault();
        handleScientific('pi');
        return;
      }
      if (key.toLowerCase() === 'e') {
        e.preventDefault();
        handleScientific('e');
        return;
      }
    }
  });

  function highlightKey(keySymbol) {
    let keyNode = null;
    const gridId = currentMode === 'standard' ? 'keypad-standard' : 'keypad-scientific';
    
    if (/\d|\./.test(keySymbol)) {
      keyNode = document.querySelector(`#${gridId} .btn-number[data-val="${keySymbol}"]`);
    } else if ('+-*/'.includes(keySymbol)) {
      keyNode = document.querySelector(`#${gridId} .btn-operator[data-val="${keySymbol}"]`);
    } else if (keySymbol === '=') {
      keyNode = document.querySelector(`#${gridId} .btn-equals`);
    } else if (keySymbol === 'backspace') {
      keyNode = document.querySelector(`#${gridId} .btn-function[data-action="backspace"]`);
    } else if (keySymbol === 'clear') {
      keyNode = document.querySelector(`#${gridId} .btn-function[data-action="clear"]`);
    }

    if (keyNode) {
      keyNode.classList.add('key-active-highlight');
      playClickSound();
      setTimeout(() => {
        keyNode.classList.remove('key-active-highlight');
      }, 100);
    }
  }

  // --- UNIT CONVERTER CONTROLLER ---
  
  function initConverterOptions() {
    converterCategory.addEventListener('change', () => {
      populateUnits();
      runConversion();
    });

    converterFromUnit.addEventListener('change', runConversion);
    converterToUnit.addEventListener('change', runConversion);
    
    // Update conversions when values are typed manually
    converterFromValue.addEventListener('input', runConversion);

    // Swap units
    convSwapBtn.addEventListener('click', () => {
      const fromVal = converterFromUnit.value;
      const toVal = converterToUnit.value;
      
      converterFromUnit.value = toVal;
      converterToUnit.value = fromVal;
      
      runConversion();
    });

    populateUnits();
  }

  function populateUnits() {
    const category = converterCategory.value;
    const catData = CONVERSION_DATA[category];
    
    converterFromUnit.innerHTML = '';
    converterToUnit.innerHTML = '';

    if (!catData) return;

    Object.keys(catData.units).forEach((unitCode, idx) => {
      const unitName = catData.units[unitCode].name;
      
      const optFrom = document.createElement('option');
      optFrom.value = unitCode;
      optFrom.textContent = unitName;
      converterFromUnit.appendChild(optFrom);

      const optTo = document.createElement('option');
      optTo.value = unitCode;
      optTo.textContent = unitName;
      converterToUnit.appendChild(optTo);
      
      // Default selects
      if (idx === 0) optFrom.selected = true;
      if (idx === 1 || (idx === 0 && Object.keys(catData.units).length === 1)) optTo.selected = true;
    });
  }

  function runConversion() {
    const category = converterCategory.value;
    const fromUnit = converterFromUnit.value;
    const toUnit = converterToUnit.value;
    const value = parseFloat(converterFromValue.value);

    if (isNaN(value)) {
      converterToValue.value = '';
      return;
    }

    const result = UnitConverter.convert(value, category, fromUnit, toUnit);
    converterToValue.value = result;
  }

  // Virtual Keypad for Converter
  const convNumpad = document.querySelector('.converter-numpad');
  convNumpad.addEventListener('click', (e) => {
    const btn = e.target.closest('.key');
    if (!btn) return;

    const val = btn.getAttribute('data-val');
    const action = btn.getAttribute('data-action');
    let currentText = converterFromValue.value;

    if (val) {
      if (val === '-') {
        // Toggle negative sign
        if (currentText.startsWith('-')) {
          converterFromValue.value = currentText.substring(1);
        } else if (currentText !== '0' && currentText !== '') {
          converterFromValue.value = '-' + currentText;
        }
      } else if (val === '.') {
        if (!currentText.includes('.')) {
          converterFromValue.value = (currentText === '' ? '0' : currentText) + '.';
        }
      } else {
        // Number digits
        if (currentText === '0') {
          converterFromValue.value = val;
        } else {
          converterFromValue.value = currentText + val;
        }
      }
    } else if (action) {
      if (action === 'clear') {
        converterFromValue.value = '0';
      } else if (action === 'backspace') {
        if (currentText.length > 1) {
          converterFromValue.value = currentText.slice(0, -1);
        } else {
          converterFromValue.value = '0';
        }
      }
    }

    runConversion();
  });

  // Converter keyboard handler
  function handleConverterKeyboard(e) {
    const key = e.key;
    let currentText = converterFromValue.value;

    if (/\d/.test(key)) {
      e.preventDefault();
      if (currentText === '0') {
        converterFromValue.value = key;
      } else {
        converterFromValue.value = currentText + key;
      }
    } else if (key === '.') {
      e.preventDefault();
      if (!currentText.includes('.')) {
        converterFromValue.value = (currentText === '' ? '0' : currentText) + '.';
      }
    } else if (key === 'Backspace') {
      e.preventDefault();
      if (currentText.length > 1) {
        converterFromValue.value = currentText.slice(0, -1);
      } else {
        converterFromValue.value = '0';
      }
    } else if (key === 'Escape') {
      e.preventDefault();
      converterFromValue.value = '0';
    } else if (key === '-') {
      e.preventDefault();
      if (currentText.startsWith('-')) {
        converterFromValue.value = currentText.substring(1);
      } else if (currentText !== '0' && currentText !== '') {
        converterFromValue.value = '-' + currentText;
      }
    }

    runConversion();
  }
});
