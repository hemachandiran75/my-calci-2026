/**
 * AuraCalc Math Engine
 * Supports standard operations, parenthesized expressions, scientific functions, constants,
 * and memory operations. Implements a safe, recursive-descent mathematical expression parser.
 */

class Calculator {
  constructor() {
    this.expression = '';
    this.currentInput = '0';
    this.memoryValue = 0;
    this.isRadMode = false; // default is DEG mode
    this.isResultShown = false;
  }

  // Set memory operations
  memoryClear() {
    this.memoryValue = 0;
    return this.memoryValue;
  }

  memoryRecall() {
    this.currentInput = this.memoryValue.toString();
    this.isResultShown = true;
    return this.currentInput;
  }

  memoryAdd(val) {
    const num = parseFloat(val);
    if (!isNaN(num)) {
      this.memoryValue += num;
    }
    return this.memoryValue;
  }

  memorySubtract(val) {
    const num = parseFloat(val);
    if (!isNaN(num)) {
      this.memoryValue -= num;
    }
    return this.memoryValue;
  }

  hasMemory() {
    return this.memoryValue !== 0;
  }

  // Parse and evaluate expressions safely
  evaluate(expressionStr) {
    // Standardise operators
    let sanitized = expressionStr
      .replace(/÷/g, '/')
      .replace(/×/g, '*')
      .replace(/−/g, '-')
      .replace(/π/g, 'pi')
      .replace(/e/g, 'e');

    // Handle implicit multiplication (e.g. "2pi" -> "2*pi", "2(" -> "2*(", ")( " -> ")*(")
    sanitized = sanitized.replace(/(\d+)(pi|e|\()/gi, '$1*$2');
    sanitized = sanitized.replace(/(pi|e)(\d+|\()/gi, '$1*$2');
    sanitized = sanitized.replace(/\)(\d+|\(|pi|e)/gi, ')*$1');

    try {
      const tokens = this.tokenize(sanitized);
      const parser = new ExpressionParser(tokens, this.isRadMode);
      const result = parser.parse();
      
      if (isNaN(result) || !isFinite(result)) {
        throw new Error('Invalid calculation');
      }
      
      // Clean precision issues, e.g. 0.1 + 0.2 = 0.30000000000000004
      return this.formatResult(result);
    } catch (err) {
      console.error(err);
      return 'Error';
    }
  }

  tokenize(str) {
    const tokens = [];
    let i = 0;
    
    while (i < str.length) {
      const char = str[i];
      
      if (/\s/.test(char)) {
        i++;
        continue;
      }
      
      // Multi-char constants or functions (pi, sin, cos, tan, log, ln, sqrt)
      if (/[a-zA-Z]/.test(char)) {
        let name = '';
        while (i < str.length && /[a-zA-Z]/.test(str[i])) {
          name += str[i];
          i++;
        }
        tokens.push({ type: 'IDENTIFIER', value: name });
        continue;
      }
      
      // Numbers (including decimals)
      if (/\d/.test(char) || char === '.') {
        let numStr = '';
        while (i < str.length && (/\d/.test(str[i]) || str[i] === '.')) {
          numStr += str[i];
          i++;
        }
        tokens.push({ type: 'NUMBER', value: parseFloat(numStr) });
        continue;
      }
      
      // Single char operators & punctuation
      if ('+-*/^!()'.indexOf(char) !== -1) {
        tokens.push({ type: 'OPERATOR', value: char });
        i++;
        continue;
      }
      
      throw new Error(`Unknown character: ${char}`);
    }
    
    return tokens;
  }

  formatResult(val) {
    if (Math.abs(val) < 1e-12 && Math.abs(val) > 0) return '0';
    
    // Convert to string and clean precision issues
    const strVal = val.toString();
    if (strVal.includes('e')) {
      // Keep scientific notation if number is extreme
      const parts = strVal.split('e');
      return parseFloat(parts[0]).toFixed(8).replace(/\.?0+$/, '') + 'e' + parts[1];
    }
    
    // Custom rounding for floating point precision correction
    const precisionResult = parseFloat(val.toPrecision(14));
    
    // Limit decimal length for UI fit
    const resultStr = precisionResult.toString();
    if (resultStr.includes('.')) {
      const parts = resultStr.split('.');
      if (parts[1].length > 10) {
        return precisionResult.toFixed(10).replace(/\.?0+$/, '');
      }
    }
    
    return resultStr;
  }
}

class ExpressionParser {
  constructor(tokens, isRadMode) {
    this.tokens = tokens;
    this.position = 0;
    this.isRadMode = isRadMode;
  }

  peek() {
    return this.position < this.tokens.length ? this.tokens[this.position] : null;
  }

  consume() {
    return this.position < this.tokens.length ? this.tokens[this.position++] : null;
  }

  parse() {
    const value = this.parseExpression();
    if (this.peek() !== null) {
      throw new Error('Unexpected tokens at end of expression');
    }
    return value;
  }

  // Expression -> Term (( '+' | '-' ) Term)*
  parseExpression() {
    let value = this.parseTerm();
    
    while (true) {
      const next = this.peek();
      if (next && next.type === 'OPERATOR' && (next.value === '+' || next.value === '-')) {
        this.consume();
        const op = next.value;
        const term = this.parseTerm();
        if (op === '+') value += term;
        else value -= term;
      } else {
        break;
      }
    }
    return value;
  }

  // Term -> Factor (( '*' | '/' ) Factor)*
  parseTerm() {
    let value = this.parseFactor();
    
    while (true) {
      const next = this.peek();
      if (next && next.type === 'OPERATOR' && (next.value === '*' || next.value === '/')) {
        this.consume();
        const op = next.value;
        const factor = this.parseFactor();
        if (op === '*') value *= factor;
        else {
          if (factor === 0) throw new Error('Division by zero');
          value /= factor;
        }
      } else {
        break;
      }
    }
    return value;
  }

  // Factor -> Power
  parseFactor() {
    return this.parsePower();
  }

  // Power -> Primary [ '!' ] [ '^' Power ]
  parsePower() {
    let value = this.parsePrimary();
    
    // Check postfix factorial
    let next = this.peek();
    if (next && next.type === 'OPERATOR' && next.value === '!') {
      this.consume();
      value = this.factorial(value);
    }
    
    next = this.peek();
    if (next && next.type === 'OPERATOR' && next.value === '^') {
      this.consume();
      const exponent = this.parsePower();
      value = Math.pow(value, exponent);
    }
    
    return value;
  }

  // Primary -> Number | Constant | Function | '(' Expression ')' | '-' Primary | '+' Primary
  parsePrimary() {
    const token = this.peek();
    if (!token) throw new Error('Unexpected end of expression');
    
    if (token.type === 'NUMBER') {
      this.consume();
      return token.value;
    }
    
    if (token.type === 'IDENTIFIER') {
      this.consume();
      const name = token.value.toLowerCase();
      
      // Check constants
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      
      // Check functions (sin, cos, tan, log, ln, sqrt)
      const nextToken = this.peek();
      if (nextToken && nextToken.type === 'OPERATOR' && nextToken.value === '(') {
        this.consume(); // consume '('
        const arg = this.parseExpression();
        
        const closeToken = this.consume();
        if (!closeToken || closeToken.type !== 'OPERATOR' || closeToken.value !== ')') {
          throw new Error('Missing closing parenthesis after function argument');
        }
        
        return this.evaluateFunction(name, arg);
      }
      
      throw new Error(`Unknown identifier: ${name}`);
    }
    
    if (token.type === 'OPERATOR') {
      if (token.value === '(') {
        this.consume();
        const value = this.parseExpression();
        const next = this.consume();
        if (!next || next.type !== 'OPERATOR' || next.value !== ')') {
          throw new Error('Missing closing parenthesis');
        }
        return value;
      }
      
      if (token.value === '-') {
        this.consume();
        return -this.parsePrimary();
      }
      
      if (token.value === '+') {
        this.consume();
        return this.parsePrimary();
      }
    }
    
    throw new Error(`Unexpected token: ${token.value}`);
  }

  evaluateFunction(name, arg) {
    switch (name) {
      case 'sin':
        return Math.sin(this.isRadMode ? arg : arg * (Math.PI / 180));
      case 'cos':
        // Correct cos(90 deg) = 0 exactly
        if (!this.isRadMode && Math.abs(arg % 180) === 90) return 0;
        return Math.cos(this.isRadMode ? arg : arg * (Math.PI / 180));
      case 'tan':
        if (!this.isRadMode && Math.abs(arg % 180) === 90) throw new Error('Tangent undefined');
        return Math.tan(this.isRadMode ? arg : arg * (Math.PI / 180));
      case 'log':
        if (arg <= 0) throw new Error('Invalid logarithm argument');
        return Math.log10(arg);
      case 'ln':
        if (arg <= 0) throw new Error('Invalid logarithm argument');
        return Math.log(arg);
      case 'sqrt':
        if (arg < 0) throw new Error('Invalid square root argument');
        return Math.sqrt(arg);
      default:
        throw new Error(`Unknown function: ${name}`);
    }
  }

  factorial(n) {
    if (n < 0 || !Number.isInteger(n)) {
      throw new Error('Factorial of non-negative integer only');
    }
    if (n > 170) return Infinity; // Avoid overflow
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
      result *= i;
    }
    return result;
  }
}
